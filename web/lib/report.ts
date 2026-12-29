// Shared report types. No imports here: scripts/eval-scorer.ts runs this file with plain Node.

export const CRITERIA = ['clarity', 'depth', 'correctness', 'examples'] as const;
export type Criterion = (typeof CRITERIA)[number];

/** One line of the call transcript, in order. */
export type Turn = { speaker: 'interviewer' | 'candidate'; text: string };

/** Marks for one answered question. Each criterion is 1 to 5. */
export type AnswerScore = {
  question: string;
  answer: string; // short summary of what the candidate said
  scores: Record<Criterion, number>;
  comment: string; // one sentence on the answer
  tip: string; // one concrete way to improve it
};

export type Report = {
  id: string;
  role: string; // RoleId
  createdAt: string; // ISO date
  durationSec: number;
  answers: AnswerScore[];
  total: number; // sum of all marks
  max: number; // answers.length * 20
  grade: string;
  summary: string;
  strengths: string[];
  improve: string[];
  sample?: boolean; // true for the built-in example report
};

/** POST /api/score body. Response: Report (200) or { error: string } (4xx/5xx). */
export type ScoreRequest = { role: string; turns: Turn[]; durationSec: number };

export function gradeFor(total: number, max: number): string {
  const pct = max ? (100 * total) / max : 0;
  if (pct >= 85) return 'A+';
  if (pct >= 75) return 'A';
  if (pct >= 65) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'E';
}

/** localStorage key for a saved report. The report page reads /report?id=<id>. */
export const reportKey = (id: string) => `ic:report:${id}`;
