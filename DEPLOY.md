# Deploy (free tier only)

Everything here runs on free plans with no card: LiveKit Cloud Build, Vercel Hobby, Gemini API free tier.

## 1. Agent on LiveKit Cloud

```bash
cd agent
# Use the project's API key instead of a browser login:
export LIVEKIT_LEGACY_AUTH=1 LIVEKIT_URL=... LIVEKIT_API_KEY=... LIVEKIT_API_SECRET=...
echo "GEMINI_API_KEY=..." > /tmp/agent-secrets.env      # never commit this file

# first time (writes livekit.toml, builds in the cloud, no Docker needed)
lk agent create --yes --region ap-south --secrets-file /tmp/agent-secrets.env
# later updates
lk agent deploy --yes
lk agent status      # should say Running
lk agent logs        # "registered worker ... agent_name: interview-coach"
rm /tmp/agent-secrets.env
```

Current deployment: agent `CA_AFqku8LbdrcA`, region `ap-south` (India West), agent name `interview-coach`.

## 2. Web on Vercel

```bash
cd web
vercel link --yes --project coach-prafulla
# add each value when prompted (or pipe it in), for the production environment:
vercel env add LIVEKIT_URL production
vercel env add LIVEKIT_API_KEY production
vercel env add LIVEKIT_API_SECRET production
vercel env add GEMINI_API_KEY production
vercel env add AGENT_NAME production          # interview-coach
vercel deploy --prod
```

Optional env: `TOKEN_DAILY_LIMIT` (token requests per IP per day, default 6, about 3 interviews), `GROQ_API_KEY` (scoring fallback), `SARVAM_API_KEY` (shows the Hindi option).

## 3. Check it

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://coach-prafulla.vercel.app        # 200
cd agent && uv run python smoke_call.py https://coach-prafulla.vercel.app          # prints the agent's greeting
```

The smoke call uses one of the day's calls for your IP and about one agent minute.
