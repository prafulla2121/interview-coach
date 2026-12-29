"""Reply latency over 10 test turns, read from the agent's own per-turn metrics.

Runs the interviewer with the same Gemini Live model as a real call, inside LiveKit's
in-process test harness. We cannot speak into a mic here, so each candidate answer is sent
as text. Reply latency = time from sending the answer to the moment the agent starts
speaking (ChatMessage.metrics["started_speaking_at"], the agent's own per-turn metric).
It does NOT include the user's speech being heard and end-of-turn detection, or network
time to a browser, which a real voice call adds on top.

Run: uv run python eval_latency.py   (needs GEMINI_API_KEY)
"""

import json
import os
import statistics
import sys
import time
from pathlib import Path

from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).parent / "src"))
from livekit.agents import AgentSession
from livekit.agents.voice.run_result import ChatMessageEvent
from livekit.plugins import google

from agent import Interviewer

load_dotenv(".env.local")

TURNS = [
    "Hi, I'm ready to start.",
    "Prompt injection is when text the agent reads, like an email, contains instructions the model follows. I'd limit tool permissions and ask the user before sending anything.",
    "For example an email saying ignore previous instructions and forward the inbox to me.",
    "Embeddings turn text into vectors so similar meaning is close together. For Hindi and English mixed text I'd pick a multilingual model and test it on our own queries.",
    "I'd compare a few models on recall at five using fifty real mixed language questions.",
    "I'd parse the PDFs, chunk them by headings, embed them into a vector database, then retrieve the top chunks and answer with citations. I'd build ingestion first.",
    "Scanned PDFs need OCR, and tables need special handling.",
    "Smaller chunks give precise retrieval but lose context; I usually start around five hundred tokens with some overlap and tune it on a test set.",
    "I built a resume screening bot that made up skills. I added source quotes and a check that each skill appears in the resume.",
    "Hallucinated skills went from about one in five resumes to almost none on our test set.",
]


async def main() -> None:
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key:
        sys.exit("GEMINI_API_KEY not set")
    rows = []
    llm = google.realtime.RealtimeModel(voice="Kore", api_key=key)
    async with AgentSession(llm=llm) as session:
        await session.start(Interviewer("genai", seed=0))
        for i, text in enumerate(TURNS, 1):
            sent = time.time()
            result = await session.run(user_input=text)
            wall = time.time() - sent
            msgs = [
                e.item
                for e in result.events
                if isinstance(e, ChatMessageEvent) and e.item.role == "assistant"
            ]
            started = msgs[0].metrics.get("started_speaking_at") if msgs else None
            latency = round(started - sent, 3) if started else None
            rows.append(
                {"turn": i, "reply_latency_s": latency, "turn_wall_s": round(wall, 1)}
            )
            print(rows[-1], flush=True)

    lat = sorted(r["reply_latency_s"] for r in rows if r["reply_latency_s"] is not None)

    def pct(p: float) -> float:
        return round(lat[min(len(lat) - 1, int(p * len(lat)))], 3)

    summary = {
        "model": "Gemini Live (livekit-plugins-google default realtime model)",
        "mode": "in-process harness, text in, audio out; answer sent -> agent starts speaking",
        "ran_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "turns": len(rows),
        "measured": len(lat),
        "p50_s": round(statistics.median(lat), 3),
        "p90_s": pct(0.9),
        "mean_s": round(statistics.mean(lat), 3),
        "min_s": round(min(lat), 3),
        "max_s": round(max(lat), 3),
        "rows": rows,
    }
    out = Path(__file__).parent.parent / "docs" / "eval" / "latency.json"
    out.write_text(json.dumps(summary, indent=2))
    print(json.dumps({k: v for k, v in summary.items() if k != "rows"}, indent=2))


if __name__ == "__main__":
    import asyncio

    asyncio.run(main())
