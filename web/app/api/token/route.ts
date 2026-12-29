import { NextResponse } from 'next/server';
import {
  AccessToken,
  type AccessTokenOptions,
  RoomAgentDispatch,
  RoomConfiguration,
  type VideoGrant,
} from 'livekit-server-sdk';
import { clientIp, takeDaily } from '@/lib/limit';
import { isRoleId } from '@/lib/roles';

type ConnectionDetails = {
  serverUrl: string;
  roomName: string;
  participantName: string;
  participantToken: string;
};

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.LIVEKIT_URL;
const AGENT_NAME = process.env.AGENT_NAME || 'interview-coach';
// Calls are capped at 12 minutes by the agent. The client may fetch a second token when the
// agent closes the room, so 6 token requests is about 3 interviews (~36 free minutes) per IP a day.
const DAILY_LIMIT = Number(process.env.TOKEN_DAILY_LIMIT || 6);

export const revalidate = 0;

export async function POST(req: Request) {
  // The upstream starter refuses to run this route in production. We open it up instead,
  // with a per-IP daily cap, a forced dispatch of our own agent and validated metadata.
  if (!LIVEKIT_URL || !API_KEY || !API_SECRET) {
    return new NextResponse('LiveKit is not configured on this server yet.', { status: 500 });
  }

  const body = await req.json().catch(() => undefined);
  let requested: RoomConfiguration | undefined;
  try {
    requested = body?.room_config
      ? RoomConfiguration.fromJson(body.room_config, { ignoreUnknownFields: true })
      : undefined;
  } catch {
    return new NextResponse('Invalid room configuration', { status: 400 });
  }

  // The browser sends {role, lang} as agent metadata. Rebuild it from allowed values only.
  let meta: { role?: unknown; lang?: unknown } = {};
  try {
    meta = JSON.parse(requested?.agents[0]?.metadata || '{}');
  } catch {
    return new NextResponse('Invalid interview settings', { status: 400 });
  }
  if (!isRoleId(meta.role)) return new NextResponse('Unknown role', { status: 400 });
  const lang = meta.lang === 'hi' ? 'hi' : 'en';

  if (!takeDaily('token', clientIp(req), DAILY_LIMIT)) {
    return new NextResponse(
      'Daily limit reached for practice interviews from your network. Try again tomorrow, or watch the demo and the sample marksheet.',
      { status: 429 }
    );
  }

  const roomConfig = new RoomConfiguration({
    agents: [
      new RoomAgentDispatch({
        agentName: AGENT_NAME,
        metadata: JSON.stringify({ role: meta.role, lang }),
      }),
    ],
  });

  const id = crypto.randomUUID().slice(0, 8);
  const roomName = `interview_${meta.role}_${id}`;
  const participantName = 'candidate';
  const participantToken = await createParticipantToken(
    { identity: `candidate_${id}`, name: participantName },
    roomName,
    roomConfig
  );

  const data: ConnectionDetails = {
    serverUrl: LIVEKIT_URL,
    roomName,
    participantName,
    participantToken,
  };
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}

function createParticipantToken(
  userInfo: AccessTokenOptions,
  roomName: string,
  roomConfig: RoomConfiguration
): Promise<string> {
  const at = new AccessToken(API_KEY, API_SECRET, { ...userInfo, ttl: '15m' });
  const grant: VideoGrant = {
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canPublishData: true,
    canSubscribe: true,
  };
  at.addGrant(grant);
  at.roomConfig = roomConfig;
  return at.toJwt();
}
