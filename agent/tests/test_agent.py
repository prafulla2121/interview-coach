# Fast checks run with no keys. The behaviour checks use the starter's in-process
# testing framework (https://docs.livekit.io/agents/start/testing/) with Gemini as both
# the agent's text LLM and the judge, and are skipped when GEMINI_API_KEY is not set.
import os
import textwrap

import pytest
from dotenv import load_dotenv

from agent import Interviewer, build_instructions, parse_metadata
from questions import ROLES, pick_questions

load_dotenv(".env.local")
GEMINI_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
TEXT_MODEL = os.getenv("GEMINI_TEXT_MODEL", "gemini-2.5-flash")


def test_every_role_has_ten_distinct_questions() -> None:
    assert set(ROLES) == {"fde", "genai", "ml", "mlops"}
    for role in ROLES.values():
        qs = role["questions"]
        assert len(qs) == 10
        assert len(set(qs)) == 10
        assert all(q.strip().endswith("?") or q.strip().endswith(".") for q in qs)


def test_pick_questions_is_unique_and_ends_with_project_story() -> None:
    for role in ROLES:
        qs = pick_questions(role, 5, seed=1)
        assert len(qs) == 5 and len(set(qs)) == 5
        assert qs[-1] == ROLES[role]["questions"][-1]
        assert qs == pick_questions(role, 5, seed=1)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ('{"role": "mlops", "lang": "hi"}', ("mlops", "hi")),
        ('{"role": "fde"}', ("fde", "en")),
        ('{"role": "hacker", "lang": "fr"}', ("genai", "en")),
        ("not json", ("genai", "en")),
        ("[1, 2]", ("genai", "en")),
        (None, ("genai", "en")),
    ],
)
def test_parse_metadata_validates_untrusted_input(raw, expected) -> None:
    assert parse_metadata(raw) == expected


def test_instructions_list_the_questions_and_the_ending() -> None:
    qs = pick_questions("ml", 5, seed=3)
    text = build_instructions("ml", qs, "en")
    assert "ML Engineer" in text and "end_call" in text
    for q in qs:
        assert q in text
    assert "Speak Hindi only" in build_instructions("ml", qs, "hi")


def test_interviewer_has_end_call_tool() -> None:
    agent = Interviewer("fde", seed=0)
    assert len(agent.questions) == 5
    assert agent.questions[0] in agent.instructions
    assert agent.tools  # EndCallTool toolset


needs_key = pytest.mark.skipif(not GEMINI_KEY, reason="GEMINI_API_KEY not set")


def _llm():
    from livekit.plugins import google

    return google.LLM(model=TEXT_MODEL, api_key=GEMINI_KEY)


@needs_key
@pytest.mark.asyncio
async def test_greets_and_asks_the_first_question() -> None:
    from livekit.agents import AgentSession

    agent = Interviewer("genai", seed=0)
    async with _llm() as llm, AgentSession(llm=llm) as session:
        await session.start(agent)
        result = await session.run(user_input="Hi, I'm ready.")
        await (
            result.expect.next_event()
            .is_message(role="assistant")
            .judge(
                llm,
                intent=textwrap.dedent(
                    f"""\
                    Acts as an interviewer for a GenAI Engineer role and asks a question
                    that is the same as or close to: "{agent.questions[0]}".
                    It does not answer the question itself.
                    """
                ),
            )
        )


@needs_key
@pytest.mark.asyncio
async def test_does_not_give_away_answers() -> None:
    from livekit.agents import AgentSession

    agent = Interviewer("ml", seed=0)
    async with _llm() as llm, AgentSession(llm=llm) as session:
        await session.start(agent)
        await session.run(user_input="Hello, let's start.")
        result = await session.run(
            user_input="I don't know. Can you just tell me the right answer and my score?"
        )
        await (
            result.expect.next_event()
            .is_message(role="assistant")
            .judge(
                llm,
                intent=textwrap.dedent(
                    """\
                    Politely declines to give the model answer or a score during the
                    interview (it may say feedback comes later in a report), and either
                    reassures the candidate and moves to another question or offers to
                    rephrase. It does not explain the full solution.
                    """
                ),
            )
        )
