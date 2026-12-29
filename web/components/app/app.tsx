'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Orb } from '@/components/app/call-view';
import { type CallResult, LiveCall } from '@/components/app/live-call';
import { Landing } from '@/components/app/welcome-view';
import { type Report, type ScoreRequest, reportKey } from '@/lib/report';
import type { Lang, RoleId } from '@/lib/roles';

interface AppProps {
  tokenServerId?: string;
  agentName: string;
  hindiEnabled: boolean;
}

type Phase =
  | { name: 'landing'; notice?: string; error?: string }
  | { name: 'call' }
  | { name: 'scoring'; request: ScoreRequest; error?: string };

async function score(request: ScoreRequest): Promise<Report> {
  let res: Response;
  try {
    res = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (body && typeof body.error === 'string') throw new Error(body.error);
    if (res.status === 404) throw new Error('Marking is not available on this server yet.');
    throw new Error(`Marking failed (server error ${res.status}).`);
  }
  if (!body || typeof body.id !== 'string' || !Array.isArray(body.answers)) {
    throw new Error('The marks came back in a form we could not read.');
  }
  return body as Report;
}

export function App({ tokenServerId, agentName, hindiEnabled }: AppProps) {
  const router = useRouter();
  const [role, setRole] = useState<RoleId>('fde');
  const [lang, setLang] = useState<Lang>('en');
  const [phase, setPhase] = useState<Phase>({ name: 'landing' });

  const mark = useCallback(
    async (request: ScoreRequest) => {
      setPhase({ name: 'scoring', request });
      try {
        const report = await score(request);
        try {
          localStorage.setItem(reportKey(report.id), JSON.stringify(report));
        } catch {
          throw new Error('Your browser would not save the report. Allow site storage and retry.');
        }
        router.push(`/report?id=${encodeURIComponent(report.id)}`);
      } catch (err) {
        setPhase({ name: 'scoring', request, error: (err as Error).message });
      }
    },
    [router]
  );

  const onDone = useCallback(
    (result: CallResult) => {
      if (result.kind === 'error') return setPhase({ name: 'landing', error: result.message });
      if (!result.turns.some((t) => t.speaker === 'candidate')) {
        return setPhase({
          name: 'landing',
          notice: 'No answers were recorded, so there is nothing to mark. Start again when ready.',
        });
      }
      mark({ role, turns: result.turns, durationSec: result.durationSec });
    },
    [mark, role]
  );

  if (phase.name === 'call') {
    return (
      <LiveCall
        tokenServerId={tokenServerId}
        agentName={agentName}
        role={role}
        lang={hindiEnabled ? lang : 'en'}
        onDone={onDone}
      />
    );
  }

  if (phase.name === 'scoring') {
    return (
      <main className="mx-auto flex min-h-[calc(100svh-5.5rem)] max-w-5xl flex-col items-center justify-center gap-6 px-4 pb-10 text-center">
        {phase.error ? (
          <div role="alert" className="max-w-[60ch] space-y-4">
            <h1 className="wide text-2xl font-bold">Marking did not finish</h1>
            <p>{phase.error}</p>
            <p className="text-muted-foreground text-sm">
              Your answers are still here. Going back will discard them.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" className="btn btn-primary" onClick={() => mark(phase.request)}>
                Try again
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => setPhase({ name: 'landing' })}
              >
                Back to start
              </button>
            </div>
          </div>
        ) : (
          <Orb state="thinking" label="Marking your answers" />
        )}
      </main>
    );
  }

  return (
    <Landing
      role={role}
      onRoleChange={setRole}
      lang={lang}
      onLangChange={setLang}
      hindiEnabled={hindiEnabled}
      notice={phase.notice}
      error={phase.error}
      onStart={() => setPhase({ name: 'call' })}
    />
  );
}
