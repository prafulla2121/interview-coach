// shortcut: in-memory per-IP daily counter, so it resets on a cold start and is per server
// instance. Fine for a demo on Vercel Hobby (instances are reused); move it to a Neon table
// (ip, day, count) if abuse shows up.
const hits = new Map<string, number>();

export function clientIp(req: Request): string {
  return (
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown'
  );
}

/** Counts one use for this IP today. Returns false when the daily limit is already used up. */
export function takeDaily(bucket: string, ip: string, limit: number): boolean {
  const key = `${bucket}:${new Date().toISOString().slice(0, 10)}:${ip}`;
  const used = hits.get(key) ?? 0;
  if (used >= limit) return false;
  if (hits.size > 10_000) hits.clear(); // keep memory bounded; old days go with it
  hits.set(key, used + 1);
  return true;
}
