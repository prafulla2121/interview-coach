'use client';

import { useEffect, useState } from 'react';
import type { AgentState } from '@livekit/components-react';
import { CallView } from '@/components/app/call-view';
import type { Turn } from '@/lib/report';
import { ROLES } from '@/lib/roles';

// A scripted loop: the interviewer asks, thinks, the candidate answers. No audio, no network.
const SCRIPT: { state: AgentState; sec: number; line?: Turn }[] = [
  {
    state: 'speaking',
    sec: 6,
    line: { speaker: 'interviewer', text: ROLES.genai.sample },
  },
  {
    state: 'listening',
    sec: 6,
    line: {
      speaker: 'candidate',
      text: 'First I would log the exact prompt. The chunk may be too long, so the answer gets lost in the middle.',
    },
  },
  { state: 'thinking', sec: 2 },
  {
    state: 'speaking',
    sec: 5,
    line: {
      speaker: 'interviewer',
      text: 'Good. How would you confirm that is the cause, and not the prompt itself?',
    },
  },
];

export function PreviewCall() {
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(252);
  const [volume, setVolume] = useState(0);
  const [mic, setMic] = useState(true);
  const { state } = SCRIPT[step];

  useEffect(() => {
    const t = setTimeout(() => setStep((s) => (s + 1) % SCRIPT.length), SCRIPT[step].sec * 1000);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Simulated speech level: syllable-like bumps while speaking, silence otherwise.
  useEffect(() => {
    if (state !== 'speaking') return setVolume(0);
    let frame = 0;
    const tick = (t: number) => {
      const s = t / 1000;
      const v = 0.45 + 0.35 * Math.sin(s * 9) * Math.sin(s * 2.3) + 0.15 * Math.sin(s * 23);
      setVolume(Math.max(0, Math.min(1, v)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  const captions = SCRIPT.slice(0, step + 1)
    .map((s) => s.line)
    .filter((l): l is Turn => !!l)
    .slice(-2);

  return (
    <CallView
      banner="Preview with simulated audio. Nothing is recorded."
      roleTitle={ROLES.genai.title}
      state={state}
      volume={volume}
      elapsedSec={elapsed}
      captions={captions}
      micEnabled={mic}
      onToggleMic={() => setMic((m) => !m)}
      onEnd={() => (window.location.href = '/')}
    />
  );
}
