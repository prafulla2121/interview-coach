"""Smoke test for a deployed stack: get a token from the web app's /api/token, join the
room as a silent candidate, and wait for the agent's spoken greeting (as a transcript).

Run: uv run python smoke_call.py https://coach-prafulla.vercel.app   (or http://localhost:3105)
Uses about one agent minute of the LiveKit free plan.
"""

import asyncio
import json
import sys
import time
import urllib.request

from livekit import rtc


async def main(base: str) -> None:
    body = {
        "room_config": {
            "agents": [
                {
                    "agent_name": "interview-coach",
                    "metadata": json.dumps({"role": "fde", "lang": "en"}),
                }
            ]
        }
    }
    req = urllib.request.Request(
        f"{base.rstrip('/')}/api/token",
        data=json.dumps(body).encode(),
        headers={"content-type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        details = json.load(r)
    print("token ok, room", details["roomName"])

    room = rtc.Room()
    heard: asyncio.Future[str] = asyncio.get_running_loop().create_future()
    text = []

    def on_stream(reader: rtc.TextStreamReader, identity: str) -> None:
        async def read() -> None:
            text.append(await reader.read_all())
            if identity.startswith("agent") and not heard.done() and len(" ".join(text)) > 40:
                heard.set_result(" ".join(text))

        asyncio.create_task(read())

    room.register_text_stream_handler("lk.transcription", on_stream)
    t0 = time.perf_counter()
    await room.connect(details["serverUrl"], details["participantToken"])
    try:
        greeting = await asyncio.wait_for(heard, timeout=45)
        print(f"agent greeting after {time.perf_counter() - t0:.1f}s: {greeting[:200]}")
    finally:
        await room.disconnect()


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3105"))
