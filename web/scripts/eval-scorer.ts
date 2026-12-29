// Score agreement eval: runs the real scorer on 15 sample answers and compares its marks
// with reference marks in scorer-samples.json. Run from web/: node --env-file=.env.local scripts/eval-scorer.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { CRITERIA, type Criterion } from '../lib/report.ts';
import { scoreTranscript } from '../lib/scorer.ts';

const TITLES: Record<string, string> = {
  fde: 'Forward Deployed Engineer',
  genai: 'GenAI Engineer',
  ml: 'ML Engineer',
  mlops: 'MLOps Engineer',
};
type Marks = Record<Criterion, number>;
type Sample = { id: string; role: string; question: string; answer: string; ref: Marks };

const { samples } = JSON.parse(
  readFileSync(new URL('./scorer-samples.json', import.meta.url), 'utf8')
) as { samples: Sample[] };

const rows: { id: string; ref: Marks; got: Marks }[] = [];
for (const s of samples) {
  const raw = await scoreTranscript(TITLES[s.role], [
    { speaker: 'interviewer', text: s.question },
    { speaker: 'candidate', text: s.answer },
  ]);
  const a = (raw.answers as { scores: Marks }[] | undefined)?.[0];
  if (!a) throw new Error(`no score returned for ${s.id}`);
  rows.push({ id: s.id, ref: s.ref, got: a.scores });
  console.log(s.id, JSON.stringify(a.scores));
  await new Promise((r) => setTimeout(r, 4500)); // stay under the free tier's requests per minute
}

const pairs = rows.flatMap((r) => CRITERIA.map((c) => [r.ref[c], r.got[c]] as const));
const pct = (n: number) => `${Math.round((100 * n) / pairs.length)}%`;
const exact = pairs.filter(([a, b]) => a === b).length;
const within1 = pairs.filter(([a, b]) => Math.abs(a - b) <= 1).length;
const mae = pairs.reduce((s, [a, b]) => s + Math.abs(a - b), 0) / pairs.length;
const totals = rows.map((r) => [sum(r.ref), sum(r.got)] as const);
function sum(m: Marks) {
  return CRITERIA.reduce((s, c) => s + m[c], 0);
}
function pearson(xy: readonly (readonly [number, number])[]) {
  const n = xy.length;
  const mx = xy.reduce((s, [x]) => s + x, 0) / n;
  const my = xy.reduce((s, [, y]) => s + y, 0) / n;
  let sxy = 0,
    sxx = 0,
    syy = 0;
  for (const [x, y] of xy) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}
const perCriterion = Object.fromEntries(
  CRITERIA.map((c) => {
    const p = rows.map((r) => Math.abs(r.ref[c] - r.got[c]));
    return [
      c,
      {
        mae: +(p.reduce((s, d) => s + d, 0) / p.length).toFixed(2),
        within1: p.filter((d) => d <= 1).length,
      },
    ];
  })
);
const summary = {
  model: process.env.GEMINI_API_KEY
    ? process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash'
    : process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  ranAt: new Date().toISOString(),
  samples: rows.length,
  markPairs: pairs.length,
  exact: pct(exact),
  within1: pct(within1),
  mae: +mae.toFixed(2),
  totalPearson: +pearson(totals).toFixed(2),
  perCriterion,
  rows,
};
writeFileSync(
  new URL('../../docs/eval/scorer-agreement.json', import.meta.url),
  JSON.stringify(summary, null, 2)
);
console.log(JSON.stringify({ ...summary, rows: undefined }, null, 2));
