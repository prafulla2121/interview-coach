'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ConnectionState, TokenSource } from 'livekit-client';
import {
  type ReceivedMessage,
  useAgent,
  useLocalParticipant,
  useSession,
  useSessionMessages,
  useTrackVolume,
} from '@livekit/components-react';
import { AgentSessionProvider } from '@/components/agents-ui/agent-session-provider';
import { StartAudioButton } from '@/components/agents-ui/start-audio-button';
import { CallView } from '@/components/app/call-view';
import type { Turn } from '@/lib/report';
import { type Lang, ROLES, type RoleId } from '@/lib/roles';

export type CallResult =
  | { kind: 'error'; message: string }
  | { kind: 'ended'; turns: Turn[]; durationSec: number };

interface LiveCallProps {
  tokenServerId?: string;
  agentName: string;
  role: RoleId;
  lang: Lang;
  onDone: (result: CallResult) => void;
}

/** Turns a failed start into one plain sentence. */
function startErrorText(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  if (name === 'NotAllowedError' || /permission denied/i.test(msg)) {
    return 'Microphone access was blocked. Allow the microphone for this site and try again.';
  }
  if (name === 'NotFoundError') return 'No microphone was found. Connect one and try again.';
  // livekit-client: "Error generating token from endpoint <url>: received <status> / <body>"
  const m = msg.match(/received (\d+) \/ ([\s\S]*)$/);
  if (m) {
    const body = m[2].trim();
    const readable = body && !body.startsWith('<') && body.length < 300;
    return readable
      ? `Could not start the interview: ${body}`
      : `Could not start the interview (server error ${m[1]}). Please try again later.`;
  }
  return 'Could not connect to the interview. Check your connection and try again.';
}

function toTurn(m: ReceivedMessage): Turn {
  const candidate =
    m.type === 'userTranscript' || (m.type !== 'agentTranscript' && !!m.from?.isLocal);
  return { speaker: candidate ? 'candidate' : 'interviewer', text: m.message };
}

export function LiveCall(props: LiveCallProps) {
  const { tokenServerId, agentName, role, lang } = props;
  // A fresh token source per call, so a new interview never reuses the last room's token.
  const tokenSource = useMemo(
    () =>
      tokenServerId
        ? TokenSource.developmentTokenServer(tokenServerId)
        : TokenSource.endpoint('/api/token'),
    [tokenServerId]
  );
  const session = useSession(tokenSource, {
    agentName,
    agentMetadata: JSON.stringify({ role, lang }),
  });

  return (
    <AgentSessionProvider session={session}>
      <LiveCallInner {...props} session={session} />
      <StartAudioButton label="Allow audio" className="fixed bottom-4 left-1/2 -translate-x-1/2" />
    </AgentSessionProvider>
  );
}

function LiveCallInner({
  role,
  onDone,
  session,
}: LiveCallProps & { session: ReturnType<typeof useSession> }) {
  const agent = useAgent();
  const { messages } = useSessionMessages(session);
  const { isMicrophoneEnabled, localParticipant } = useLocalParticipant({ room: session.room });
  const volume = useTrackVolume(agent.microphoneTrack, {
    fftSize: 512,
    smoothingTimeConstant: 0.55,
  });

  // Transcript survives the disconnect: entries are only ever added or updated, by message id.
  const transcript = useRef(new Map<string, Turn>());
  for (const m of messages) transcript.current.set(m.id, toTurn(m));
  const turns = [...transcript.current.values()].filter((t) => t.text.trim());

  const started = useRef(false);
  const startedAt = useRef<number | null>(null);
  const finished = useRef(false);
  const failure = useRef<string | null>(null);
  const userEnded = useRef(false);
  const [elapsed, setElapsed] = useState(0);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    if (started.current) return; // React dev mode runs effects twice
    started.current = true;
    session.start().catch((err) => {
      if (userEnded.current) return; // ended while connecting; the disconnect effect finishes
      console.error(err);
      finished.current = true;
      session.end().catch(() => {});
      onDone({ kind: 'error', message: startErrorText(err) });
    });
  }, [session, onDone]);

  const connected = session.connectionState === ConnectionState.Connected;
  useEffect(() => {
    if (!connected || startedAt.current) return;
    startedAt.current = Date.now();
  }, [connected]);

  useEffect(() => {
    const id = setInterval(() => {
      if (startedAt.current) setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (agent.state === 'failed' && !failure.current) {
      failure.current =
        'The interviewer did not join the call. Please try again in a minute.' +
        (agent.failureReasons?.length ? ` (${agent.failureReasons.join('; ')})` : '');
      session.end().catch(() => {});
    }
  }, [agent.state, agent.failureReasons, session]);

  // The call is over when the room disconnects: the user ended it or the agent closed the room.
  const disconnected = session.connectionState === ConnectionState.Disconnected;
  useEffect(() => {
    if (!disconnected || finished.current || (!startedAt.current && !userEnded.current)) return;
    finished.current = true;
    if (failure.current && !turns.some((t) => t.speaker === 'candidate')) {
      onDone({ kind: 'error', message: failure.current });
      return;
    }
    onDone({
      kind: 'ended',
      turns,
      durationSec: startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : 0,
    });
  }, [disconnected, turns, onDone]);

  return (
    <CallView
      roleTitle={ROLES[role].title}
      state={agent.state}
      volume={volume}
      elapsedSec={elapsed}
      captions={turns.slice(-2)}
      micEnabled={isMicrophoneEnabled}
      onToggleMic={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
      ending={ending}
      onEnd={() => {
        setEnding(true);
        userEnded.current = true;
        session.end().catch(() => {});
      }}
    />
  );
}
