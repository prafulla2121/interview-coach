'use client';

import type { AgentState } from '@livekit/components-react';
import { MicrophoneIcon, MicrophoneSlashIcon } from '@phosphor-icons/react';
import { AgentAudioVisualizerAura } from '@/components/agents-ui/agent-audio-visualizer-aura';
import type { Turn } from '@/lib/report';

const TARGET_SEC = 10 * 60;

const mmss = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

function stateLook(state: AgentState): { label: string; color: string } {
  switch (state) {
    case 'listening':
    case 'pre-connect-buffering':
      return { label: 'Listening', color: 'var(--primary)' };
    case 'thinking':
      return { label: 'Thinking', color: 'var(--orb-think)' };
    case 'speaking':
      return { label: 'Speaking', color: 'var(--primary)' };
    case 'idle':
      return { label: 'Waiting', color: 'var(--orb-wait)' };
    default:
      return { label: 'Connecting', color: 'var(--orb-wait)' };
  }
}

/** The voice orb on its own; also used for the "marking" screen. */
export function Orb({
  state,
  volume,
  label,
}: {
  state: AgentState;
  volume?: number;
  label?: string;
}) {
  const look = stateLook(state);
  return (
    <div className="flex flex-col items-center gap-3">
      <AgentAudioVisualizerAura
        state={state}
        volume={volume}
        color={look.color}
        className="size-[min(78vw,44svh,380px)] [mask-image:radial-gradient(closest-side,black_72%,transparent)]"
        aria-hidden
      />
      <p aria-live="polite" className="wide text-muted-foreground text-sm font-semibold">
        {label ?? look.label}
      </p>
    </div>
  );
}

export interface CallViewProps {
  roleTitle: string;
  state: AgentState;
  /** Agent audio level, 0 to 1. */
  volume: number;
  elapsedSec: number;
  /** Last lines of the conversation, oldest first. */
  captions: Turn[];
  micEnabled: boolean;
  onToggleMic: () => void;
  onEnd: () => void;
  ending?: boolean;
  banner?: string;
}

export function CallView({
  roleTitle,
  state,
  volume,
  elapsedSec,
  captions,
  micEnabled,
  onToggleMic,
  onEnd,
  ending,
  banner,
}: CallViewProps) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-5.5rem)] max-w-5xl flex-col px-4 pb-6 sm:px-8">
      {banner && (
        <p className="border-rule bg-surface mb-4 rounded-md border px-3 py-2 text-sm">{banner}</p>
      )}
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="wide font-bold">{roleTitle} interview</h1>
        <p className="text-muted-foreground tabular-nums">
          <span className="sr-only">Time: </span>
          <span className={elapsedSec > TARGET_SEC ? 'text-foreground font-semibold' : undefined}>
            {mmss(elapsedSec)}
          </span>{' '}
          / {mmss(TARGET_SEC)}
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center py-6">
        <Orb state={state} volume={volume} />
      </div>

      <div className="mx-auto mb-6 min-h-[5.5rem] w-full max-w-[70ch] space-y-1.5">
        {captions.map((c, i) => (
          <p
            key={i}
            className={
              i === captions.length - 1 ? 'text-foreground' : 'text-muted-foreground text-sm'
            }
          >
            <span className="condensed text-muted-foreground mr-2 font-semibold">
              {c.speaker === 'interviewer' ? 'Interviewer' : 'You'}
            </span>
            {c.text}
          </p>
        ))}
      </div>

      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={onToggleMic}
          aria-pressed={!micEnabled}
          className="btn btn-quiet aria-pressed:bg-surface"
        >
          {micEnabled ? <MicrophoneIcon size={18} /> : <MicrophoneSlashIcon size={18} />}
          Mute
        </button>
        <button type="button" onClick={onEnd} disabled={ending} className="btn btn-primary">
          {ending ? 'Ending…' : 'End interview'}
        </button>
      </div>
    </main>
  );
}
