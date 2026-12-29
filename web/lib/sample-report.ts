import type { Report } from './report';

// A made-up example so the report page can be seen without a call. Shown with a "Sample" label.
export const SAMPLE_REPORT: Report = {
  id: 'sample',
  role: 'genai',
  createdAt: '2026-12-29T10:00:00.000Z',
  durationSec: 552,
  sample: true,
  answers: [
    {
      question:
        'Walk me through how you would build a chatbot that answers questions over ten thousand internal PDFs.',
      answer:
        'Parse PDFs, chunk them, embed into a vector database, retrieve top five chunks and pass them to the LLM with citations.',
      scores: { clarity: 4, depth: 3, correctness: 4, examples: 2 },
      comment: 'A correct, well ordered pipeline, but it stays at the happy path.',
      tip: 'Mention how you would handle scanned PDFs and tables, and how you would test retrieval quality.',
    },
    {
      question:
        'Your RAG system retrieves the right chunk but the model still answers wrongly. What could be going on?',
      answer:
        'The chunk might be too long so the answer is lost in the middle, or the prompt does not tell the model to stick to the context.',
      scores: { clarity: 4, depth: 4, correctness: 4, examples: 3 },
      comment: 'Good causes named, with a sensible first check.',
      tip: 'Add a concrete step: log the exact prompt and replay it with a smaller context to confirm the cause.',
    },
    {
      question: 'How would you evaluate an LLM feature before shipping it?',
      answer: 'I would try some questions myself and check if the answers look fine.',
      scores: { clarity: 3, depth: 1, correctness: 2, examples: 1 },
      comment: 'Manual spot checks only, with no test set or metric.',
      tip: 'Describe a fixed test set of 50 to 100 real questions, a metric like answer correctness, and a pass bar before release.',
    },
    {
      question: 'What is prompt injection, and how would you defend an agent that can read emails?',
      answer:
        'Text in the email can contain instructions the model follows. I would separate tool permissions, ask the user before sending anything, and never put secrets in the prompt.',
      scores: { clarity: 5, depth: 4, correctness: 5, examples: 3 },
      comment: 'Clear definition and layered defences.',
      tip: 'Give one real attack example, such as a hidden instruction to forward the inbox, to make it memorable.',
    },
    {
      question: 'Tell me about an LLM project you built. What broke, and how did you fix it?',
      answer:
        'A resume screening bot. It made up skills that were not in the resume. I added quotes from the source and a check that each skill appears in the text.',
      scores: { clarity: 4, depth: 4, correctness: 4, examples: 5 },
      comment: 'A real story with a clear problem and fix.',
      tip: 'Close with a number: how often it hallucinated before and after the fix.',
    },
  ],
  total: 69,
  max: 100,
  grade: 'B',
  summary:
    'Solid on RAG basics and security. The weakest area is evaluation: answers need test sets, metrics and numbers.',
  strengths: ['Clear structure when explaining a pipeline', 'Good real project story'],
  improve: [
    'Talk about how you measure quality, not only how you build',
    'Use one concrete example per answer',
  ],
};
