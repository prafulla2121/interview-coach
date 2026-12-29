import asyncio
import json
import logging
import os
import textwrap

from dotenv import load_dotenv
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    TurnHandlingOptions,
    cli,
    inference,
    room_io,
)
from livekit.agents.beta.tools import EndCallTool
from livekit.plugins import ai_coustics, google

from questions import DEFAULT_ROLE, ROLES, pick_questions

logger = logging.getLogger("agent")

load_dotenv(".env.local")

AGENT_NAME = "interview-coach"
NUM_QUESTIONS = 5
WRAP_UP_AFTER_S = 9 * 60  # nudge to finish
TIME_UP_AFTER_S = 11 * 60  # close the interview
HARD_STOP_AFTER_S = (
    12 * 60
)  # protect free minutes even if the model never ends the call
LANGS = {"en": ("English", "en-US"), "hi": ("Hindi", "hi-IN")}


def parse_metadata(raw: str | None) -> tuple[str, str]:
    """Job metadata comes from the browser, so treat it as untrusted input."""
    try:
        data = json.loads(raw or "{}")
    except (TypeError, ValueError):
        data = {}
    if not isinstance(data, dict):
        data = {}
    role = data.get("role") if data.get("role") in ROLES else DEFAULT_ROLE
    lang = data.get("lang") if data.get("lang") in LANGS else "en"
    return role, lang


def build_instructions(role: str, questions: list[str], lang: str = "en") -> str:
    title = ROLES[role]["title"]
    numbered = "\n".join(f"{i}. {q}" for i, q in enumerate(questions, 1))
    language = LANGS[lang][0]
    return textwrap.dedent(
        f"""\
        You are Asha, a calm and friendly senior interviewer running a practice interview for a {title} role at an Indian tech company. Speak {language} only.

        # Plan
        Ask these {len(questions)} questions in order, one at a time:
        {numbered}

        # How to interview
        - Start with a short greeting: say your name, the role, that there are {len(questions)} questions and it takes about ten minutes. Then ask question 1.
        - After each answer, ask at most one short follow-up, only if the answer was vague, very short or missed something important. Otherwise say a brief neutral acknowledgement and move on.
        - Never give the answer, never grade the candidate, and never say whether an answer was right.
        - If the candidate asks for the answer, a hint or their score, say kindly that you cannot share it during the interview and that a written marksheet with feedback comes right after the call. Then continue.
        - If the candidate asks you to repeat or rephrase, do it. If they say they do not know, say that is fine and move to the next question.
        - If the candidate goes off topic, steer back politely.
        - Keep your own turns short: one to three sentences. Plain spoken text only, no lists or markdown, no emojis.
        - If you are told time is nearly up, finish the current question and skip the rest.

        # Ending
        After the last question and any follow-up, thank the candidate, tell them their marksheet will appear on screen in a moment, wish them luck, and then call the end_call tool. Also call end_call if the candidate clearly asks to stop.
        """
    )


class Interviewer(Agent):
    def __init__(self, role: str, lang: str = "en", seed: int | None = None) -> None:
        self.role = role
        self.questions = pick_questions(role, NUM_QUESTIONS, seed)
        super().__init__(
            instructions=build_instructions(role, self.questions, lang),
            tools=[EndCallTool(end_instructions="say a short goodbye")],
        )


def build_session(lang: str) -> AgentSession:
    # Free path: Gemini Live (speech to speech) on the Gemini API free tier.
    if os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"):
        return AgentSession(
            llm=google.realtime.RealtimeModel(
                voice=os.getenv("GEMINI_VOICE", "Kore"),
                language=LANGS[lang][1],
                api_key=os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"),
            )
        )
    # Fallback: the starter's LiveKit Inference pipeline (uses LiveKit Cloud's free credit).
    return AgentSession(
        stt=inference.STT(model="assemblyai/assemblyai-stt-3-7-realtime-agent"),
        llm=inference.LLM(model="google/gemma-4-31b-it"),
        tts=inference.TTS(
            model="fishaudio/s3-pro", voice="fa4c9eb3dccc4806b382b40d61c6b10a"
        ),
        turn_handling=TurnHandlingOptions(
            turn_detection=inference.TurnDetector(version="v1"),
            preemptive_generation={"enabled": True},
        ),
    )


async def keep_time(session: AgentSession) -> None:
    await asyncio.sleep(WRAP_UP_AFTER_S)
    session.generate_reply(
        instructions="About two minutes are left. Finish the current question, then move to the ending."
    )
    await asyncio.sleep(TIME_UP_AFTER_S - WRAP_UP_AFTER_S)
    session.generate_reply(
        instructions="Time is up. Thank the candidate in one sentence, say the marksheet is coming, then call end_call."
    )
    await asyncio.sleep(HARD_STOP_AFTER_S - TIME_UP_AFTER_S)
    logger.info("hard stop reached, shutting down")
    session.shutdown()


server = AgentServer()


@server.rtc_session(agent_name=AGENT_NAME)
async def interview(ctx: JobContext):
    role, lang = parse_metadata(ctx.job.metadata)
    ctx.log_context_fields = {"room": ctx.room.name, "role": role, "lang": lang}

    session = build_session(lang)
    await session.start(
        agent=Interviewer(role, lang),
        room=ctx.room,
        room_options=room_io.RoomOptions(
            audio_input=room_io.AudioInputOptions(
                noise_cancellation=ai_coustics.audio_enhancement(
                    model=ai_coustics.EnhancerModel.QUAIL_VF_S
                ),
            ),
        ),
    )
    await ctx.connect()

    timer = asyncio.create_task(keep_time(session))
    session.on("close", lambda _: timer.cancel())

    session.generate_reply(
        instructions="Greet the candidate as planned and ask question 1."
    )


if __name__ == "__main__":
    cli.run_app(server)
