// Run: node --test scripts/  (Node 22+ runs TypeScript directly)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradeFor } from '../lib/report.ts';
import { cleanTurns, toReport } from '../lib/scorer.ts';

test('cleanTurns drops junk, trims, and needs a candidate answer', () => {
  const turns = cleanTurns([
    { speaker: 'interviewer', text: '  Q1?  ' },
    { speaker: 'hacker', text: 'x' },
    { speaker: 'candidate', text: '' },
    { speaker: 'candidate', text: 'A'.repeat(5000) },
    null,
  ]);
  assert.equal(turns.length, 2);
  assert.equal(turns[0].text, 'Q1?');
  assert.equal(turns[1].text.length, 4000);
  assert.throws(() => cleanTurns([{ speaker: 'interviewer', text: 'hi' }]), /No candidate/);
  assert.throws(() => cleanTurns('nope'), /array/);
});

test('toReport clamps marks and computes total, max and grade in code', () => {
  const r = toReport(
    {
      answers: [
        {
          question: 'Q1',
          answer: 'a',
          scores: { clarity: 9, depth: 0, correctness: 3.4, examples: 'x' },
          comment: 'c',
          tip: 't',
        },
        { question: '  ', answer: 'skipped' },
        {
          question: 'Q2',
          answer: 'b',
          scores: { clarity: 5, depth: 5, correctness: 5, examples: 5 },
        },
      ],
      summary: 's',
      strengths: ['a', 'b', 'c', 'd'],
    },
    'ml',
    61.6,
    'id1'
  );
  assert.equal(r.answers.length, 2);
  assert.deepEqual(r.answers[0].scores, { clarity: 5, depth: 1, correctness: 3, examples: 1 });
  assert.equal(r.total, 30);
  assert.equal(r.max, 40);
  assert.equal(r.grade, 'A'); // 75%
  assert.equal(r.durationSec, 62);
  assert.equal(r.strengths.length, 3);
  assert.deepEqual(r.improve, []);
});

test('gradeFor bands', () => {
  assert.equal(gradeFor(17, 20), 'A+');
  assert.equal(gradeFor(10, 20), 'C');
  assert.equal(gradeFor(4, 20), 'E');
  assert.equal(gradeFor(0, 0), 'E');
});
