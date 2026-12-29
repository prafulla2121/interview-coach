// Keep ids in sync with agent/src/questions.py (ROLES).
export const ROLES = {
  fde: {
    title: 'Forward Deployed Engineer',
    short: 'FDE',
    covers: 'Customer debugging, scoping a proof of concept, shipping under changing requirements.',
    sample:
      'A customer says our assistant gives wrong answers about their own documents. How do you debug that on a call?',
  },
  genai: {
    title: 'GenAI Engineer',
    short: 'GenAI',
    covers: 'RAG, evaluation, prompt injection, tool calling, cost and latency.',
    sample:
      'Your RAG system retrieves the right chunk but the model still answers wrongly. What could be going on?',
  },
  ml: {
    title: 'ML Engineer',
    short: 'ML',
    covers: 'Bias and variance, imbalanced data, leakage, metrics, feature design.',
    sample: 'Your model has 98% accuracy but the business says it is useless. What might be wrong?',
  },
  mlops: {
    title: 'MLOps Engineer',
    short: 'MLOps',
    covers: 'Notebook to production, drift, CI/CD for models, GPU serving, safe rollouts.',
    sample: 'Predictions in production differ from what you saw offline. How do you debug that?',
  },
} as const;

export type RoleId = keyof typeof ROLES;
export const ROLE_IDS = Object.keys(ROLES) as RoleId[];
export const isRoleId = (v: unknown): v is RoleId => typeof v === 'string' && v in ROLES;

export type Lang = 'en' | 'hi';
