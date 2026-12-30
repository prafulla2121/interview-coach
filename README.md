# Interview Coach

Practise a technical interview out loud. Pick a role, talk to a voice interviewer for about ten minutes, and get a marksheet that scores each answer on clarity, depth, correctness and examples, with one concrete tip per answer.

Roles: Forward Deployed Engineer, GenAI Engineer, ML Engineer, MLOps Engineer. Each has its own bank of ten realistic questions; every call asks five of them, with follow-ups when an answer is vague.

**Live:** https://coach-prafulla.vercel.app · **Sample marksheet (no call needed):** https://coach-prafulla.vercel.app/report?id=sample

![Demo: landing, call and marksheet](docs/media/demo.gif)

| Landing | Call | Marksheet |
| --- | --- | --- |
| ![Landing, light](docs/media/landing-light.png) | ![Call view with the voice orb](docs/media/call-preview.png) | ![Marksheet, light](docs/media/report-light.png) |
| ![Landing, dark](docs/media/landing-dark.png) | ![Landing at 400px](docs/media/landing-mobile.png) | ![Marksheet, dark](docs/media/report-dark.png) |
| ![Role picker with keyboard focus](docs/media/role-picker-keyboard.png) | ![Call view at 400px](docs/media/call-mobile.png) | ![Marksheet at 400px](docs/media/report-mobile.png) |

The call screenshots come from `/preview`, which plays simulated audio (no microphone needed).

## How it works

```mermaid
flowchart LR
  subgraph Browser
    L[Landing: pick role] --> C[Call view: voice orb + captions]
    C -->|transcript| S[Marksheet page]
  end
  subgraph Vercel["Next.js on Vercel (web/)"]
    T["/api/token<br/>per-IP daily cap,<br/>validated role"]
    R["/api/score<br/>rubric scorer"]
  end
  subgraph LK["LiveKit Cloud (free Build plan)"]
    Room((WebRTC room))
    A["Interviewer agent (agent/)<br/>question bank, timekeeping,<br/>end_call tool"]
  end
  L -->|role, lang| T -->|token + agent dispatch| C
  C <-->|audio| Room <--> A
  A <-->|speech to speech| G[Gemini Live API<br/>free tier]
  C -->|POST transcript| R -->|JSON schema| F[Gemini 2.5 Flash<br/>free tier]
  R -->|report JSON| S
```

1. The landing page sends the chosen role to `/api/token`. The route checks the role against a fixed list, applies a per-IP daily limit, and returns a LiveKit token that dispatches the `interview-coach` agent with `{role, lang}` as metadata.
2. The agent (Python, LiveKit Agents) picks five questions from that role's bank, greets the candidate and runs the interview on **Gemini Live** (speech to speech, free tier). It asks at most one follow-up per question, never gives answers or scores, nudges itself to wrap up at 9 minutes, closes at 11, and hard-stops at 12 to protect free minutes. It ends the call with LiveKit's `EndCallTool`.
3. The browser keeps the live transcript. When the call ends it posts it to `/api/score`, which asks Gemini 2.5 Flash (JSON schema output, temperature 0) to find each question and answer and mark it 1 to 5 on four criteria. Totals and the grade are computed in code, not by the model. The report is saved in the browser (localStorage), so no database is needed.

## Built on two LiveKit starters — what I added

The first two commits import the upstream starters unchanged (both MIT, licences kept in `web/LICENSE` and `agent/LICENSE`):

- `web/` ← [livekit-examples/agent-starter-react](https://github.com/livekit-examples/agent-starter-react) @ `8387d98`
- `agent/` ← [livekit-examples/agent-starter-python](https://github.com/livekit-examples/agent-starter-python) @ `2a68550`

Everything after that is mine:

- **Interviewer agent** (`agent/src/agent.py`, `agent/src/questions.py`): four role question banks (40 questions), interview instructions, metadata validation, Gemini Live realtime pipeline (falls back to the starter's LiveKit Inference pipeline if no Gemini key), timekeeping, end-of-call.
- **Score report** (`web/lib/scorer.ts`, `web/app/api/score`): rubric, transcript cleaning and size limits, Gemini with retry on 429/503, Groq fallback, report shaping and grading.
- **Token route** (`web/app/api/token`): the upstream route refuses to run in production; mine runs with a per-IP daily cap, always dispatches our agent, and rebuilds the metadata from allowed values.
- **New UI**: brand, landing with role picker, WebGL voice orb that reacts to the agent's audio, marksheet report page with print styles, light and dark themes, keyboard and reduced-motion support.
- **Tests and evals**: unit tests on both sides, LLM-judged agent behaviour tests, a latency eval and a scorer agreement eval (below), simulation scenarios rewritten for the interviewer.

## Evaluation (real runs)

### Reply latency (Gemini Live, 10 turns)

`agent/eval_latency.py` runs the interviewer with the same Gemini Live model as a real call, in LiveKit's in-process test harness. Each candidate answer is sent as text (no microphone in CI); latency is the time from sending the answer to the agent starting to speak, read from the agent's per-turn metrics (`started_speaking_at`). Raw data: [`docs/eval/latency.json`](docs/eval/latency.json).

| Turns | p50 | p90 | mean | min | max |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.85 s | 2.78 s | 1.98 s | 1.46 s | 2.78 s |

Not included: hearing the user's speech and end-of-turn detection, and network time to the browser. A real voice call adds those on top. Run on 2026-12-29 from India against the Gemini API free tier.

### Score agreement (15 sample answers)

`web/scripts/eval-scorer.ts` runs the real scorer on 15 written answers across the four roles, from strong to wrong-but-confident to "I don't know", and compares its marks with reference marks in [`web/scripts/scorer-samples.json`](web/scripts/scorer-samples.json). Raw data: [`docs/eval/scorer-agreement.json`](docs/eval/scorer-agreement.json).

| Model | Mark pairs | Exact match | Within ±1 | Mean abs. error | Pearson r (answer totals) |
| --- | --- | --- | --- | --- | --- |
| gemini-2.5-flash | 60 (15 × 4) | 78% | 98% | 0.23 | 0.99 |

Per criterion, mean absolute error: clarity 0.27, depth 0.13, correctness 0.13, examples 0.40 (the scorer is stricter than my reference on "examples").

**Honest caveat:** the reference marks were written by the builder (an AI coding agent working for me), not by an experienced human interviewer, and the sample answers were written by the same builder. So this shows the scorer is consistent with one careful reading of the rubric, not that it matches real interviewers. Re-grade `scorer-samples.json` yourself and re-run the eval before trusting these numbers.

### Tests

- `cd agent && uv run pytest` — 12 tests: question banks, metadata validation (untrusted input), instructions, plus 2 LLM-judged behaviour tests (greets and asks question 1; declines to give answers or scores). The judged tests skip without `GEMINI_API_KEY`.
- `cd web && node --test scripts/` — scorer input cleaning, mark clamping, totals and grade bands.
- `agent/smoke_call.py <url>` — joins a real room through `/api/token` and waits for the deployed agent's greeting.
  Run against the live site on 2026-12-29: token issued, agent joined and greeted ("Hello, I'm Asha and I'll be your interviewer today for the Forward Deployed Engineer role..."). The full first line arrived 20.3 s after connecting; that includes agent dispatch and the whole spoken sentence, since the script waits for the complete transcript.

## Run locally

Needs Node 22+ with pnpm 9, Python 3.12+ with [uv](https://docs.astral.sh/uv/), a free [LiveKit Cloud](https://cloud.livekit.io) project and a free [Gemini API key](https://aistudio.google.com/apikey).

```bash
# agent
cd agent
cp .env.example .env.local   # fill LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, GEMINI_API_KEY
uv sync
uv run python src/agent.py dev

# web (second terminal)
cd web
cp .env.example .env.local   # same LIVEKIT_* values, GEMINI_API_KEY, AGENT_NAME=interview-coach
pnpm install
pnpm dev --port 3105         # http://localhost:3105
```

Evals: `cd agent && uv run python eval_latency.py` and, with the env loaded, `cd web && node scripts/eval-scorer.ts`.

## Free-tier deploy notes and limits

- **Web:** Vercel Hobby (`coach-prafulla`). Env vars: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `GEMINI_API_KEY`, `AGENT_NAME`. Optional `TOKEN_DAILY_LIMIT` (default 6 token requests per IP per day, about 3 interviews).
- **Agent:** LiveKit Cloud Build plan (free, no card): agent hosting plus 1,000 agent minutes a month. Deployed with `lk agent create` / `lk agent deploy` from `agent/` (region `ap-south`); `GEMINI_API_KEY` is stored as an agent secret.
- **Models:** Gemini API free tier for both the live voice and the scoring. Free-tier limits are low and Google sometimes answers "high demand"; the scorer retries, the call can still fail at busy times.
- **Limits by design:** 12-minute hard stop per call; about 3 calls (6 token requests) and 15 scorings per IP per day. The per-IP counter lives in server memory (resets on a cold start, per instance) — good enough for a demo, not for real abuse protection.
- **If the free minutes run out**, the demo GIF and the [sample marksheet](https://coach-prafulla.vercel.app/report?id=sample) still show the whole flow.
- **Hindi:** Gemini Live can run the interview in Hindi (`lang: "hi"` → `hi-IN`). The UI only offers it when `SARVAM_API_KEY` is set on the web app; the Sarvam plugin itself could not be installed with LiveKit Agents 1.9, so Hindi uses Gemini Live's own voice and is untested.

See [DEPLOY.md](DEPLOY.md) for the exact commands.

## Licence

MIT. The two upstream starters are MIT-licensed by LiveKit; see `web/LICENSE` and `agent/LICENSE`.
