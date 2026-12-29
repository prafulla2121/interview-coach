import { App } from '@/components/app/app';

// Token source: the LiveKit Cloud development token server (LIVEKIT_TOKEN_SERVER_ID) if set,
// otherwise the included /api/token endpoint.
export default function Page() {
  return (
    <App
      tokenServerId={process.env.LIVEKIT_TOKEN_SERVER_ID}
      agentName={process.env.AGENT_NAME || 'interview-coach'}
      hindiEnabled={!!process.env.SARVAM_API_KEY}
    />
  );
}
