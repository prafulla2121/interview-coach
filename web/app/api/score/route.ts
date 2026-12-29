import { NextResponse } from 'next/server';
import { clientIp, takeDaily } from '@/lib/limit';
import { ROLES, isRoleId } from '@/lib/roles';
import { cleanTurns, scoreTranscript, scorerConfigured, toReport } from '@/lib/scorer';

export const revalidate = 0;
export const maxDuration = 60;

const err = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!scorerConfigured()) return err('Scoring is not configured on this server yet.', 503);

  const body = await req.json().catch(() => undefined);
  const role = body?.role;
  if (!isRoleId(role)) return err('Unknown role.', 400);
  let turns;
  try {
    turns = cleanTurns(body.turns);
  } catch (e) {
    return err((e as Error).message, 400);
  }
  // Allows retries after a failed scoring, but stops one visitor burning the free LLM quota.
  if (!takeDaily('score', clientIp(req), 15))
    return err('Daily scoring limit reached. Try again tomorrow.', 429);

  try {
    const raw = await scoreTranscript(ROLES[role].title, turns);
    const report = toReport(raw, role, Number(body.durationSec), crypto.randomUUID().slice(0, 12));
    if (!report.answers.length) return err('No answered questions were found in the call.', 422);
    return NextResponse.json(report, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error(e);
    return err('The marking model did not respond. Try again in a minute.', 502);
  }
}
