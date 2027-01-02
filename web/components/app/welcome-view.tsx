import Link from 'next/link';
import { CRITERIA } from '@/lib/report';
import { type Lang, ROLES, ROLE_IDS, type RoleId } from '@/lib/roles';

const CRITERIA_TEXT: Record<(typeof CRITERIA)[number], string> = {
  clarity: 'Is the answer easy to follow, with a clear order?',
  depth: 'Does it go past the first step, into trade-offs and edge cases?',
  correctness: 'Is what you said technically right?',
  examples: 'Do you back it up with a real case, a number or a story?',
};

const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'Hindi (हिन्दी)' },
];

interface LandingProps {
  role: RoleId;
  onRoleChange: (role: RoleId) => void;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  hindiEnabled: boolean;
  notice?: string;
  error?: string;
  onStart: () => void;
}

const rowClass =
  'flex cursor-pointer gap-4 border-b px-3 py-4 has-[:checked]:bg-surface has-[:checked]:shadow-[inset_3px_0_0_var(--primary)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary';

export function Landing({
  role,
  onRoleChange,
  lang,
  onLangChange,
  hindiEnabled,
  notice,
  error,
  onStart,
}: LandingProps) {
  return (
    <>
      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">
        <section className="max-w-[70ch] pt-10 pb-12 sm:pt-16">
          <h1 className="wide text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
            Practise your interview out loud
          </h1>
          <p className="text-muted-foreground mt-5 text-lg">
            A voice interviewer asks you five questions for the role you pick. At the end you get a
            marksheet with marks and one tip for every answer.
          </p>
        </section>

        <form
          className="max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            onStart();
          }}
        >
          <fieldset>
            <legend id="role-label" className="wide mb-3 text-xl font-bold">
              Choose a role
            </legend>
            <div role="radiogroup" aria-labelledby="role-label" className="border-t">
              {ROLE_IDS.map((id) => {
                const r = ROLES[id];
                return (
                  <label key={id} className={rowClass}>
                    <input
                      type="radio"
                      name="role"
                      value={id}
                      checked={role === id}
                      onChange={() => onRoleChange(id)}
                      className="accent-primary mt-1.5 size-4 shrink-0 outline-none"
                    />
                    <span className="min-w-0">
                      <span className="block font-bold">{r.title}</span>
                      <span className="text-muted-foreground block">{r.covers}</span>
                      <span className="mt-1.5 block text-sm italic">“{r.sample}”</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {hindiEnabled && (
            <fieldset className="mt-8">
              <legend id="lang-label" className="wide mb-3 text-xl font-bold">
                Language
              </legend>
              <div role="radiogroup" aria-labelledby="lang-label" className="flex flex-wrap gap-2">
                {LANGS.map((l) => (
                  <label
                    key={l.id}
                    className="has-[:checked]:bg-surface has-[:checked]:border-primary has-[:focus-visible]:outline-primary flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
                  >
                    <input
                      type="radio"
                      name="lang"
                      value={l.id}
                      checked={lang === l.id}
                      onChange={() => onLangChange(l.id)}
                      className="accent-primary size-4 outline-none"
                    />
                    {l.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-8">
            {(error || notice) && (
              <p
                role={error ? 'alert' : 'status'}
                className="bg-surface mb-4 max-w-[70ch] rounded-md border px-4 py-3"
              >
                {error ?? notice}
              </p>
            )}
            <button type="submit" className="btn btn-primary px-6 text-base">
              Start interview
            </button>
            <p className="text-muted-foreground mt-3 max-w-[60ch] text-sm">
              Uses your microphone. About 10 minutes, 5 questions. You get a marksheet at the end.
            </p>
          </div>
        </form>

        <section aria-labelledby="marking" className="mt-20 max-w-3xl">
          <h2 id="marking" className="wide text-2xl font-bold">
            How you are marked
          </h2>
          <p className="text-muted-foreground mt-2 max-w-[70ch]">
            Each answer gets a mark out of 5 on four things, so 20 per question.
          </p>
          <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {CRITERIA.map((c) => (
              <div key={c} className="border-t pt-3">
                <dt className="font-bold capitalize">{c}</dt>
                <dd className="text-muted-foreground">{CRITERIA_TEXT[c]}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="demo" className="mt-20">
          <h2 id="demo" className="wide text-2xl font-bold">
            What a call looks like
          </h2>
          {/* eslint-disable-next-line @next/next/no-img-element -- animated demo, served as is */}
          <img
            src="/demo.gif"
            alt="A practice call: a teal voice orb in the middle of the screen, a timer at the top, live captions of the interviewer's question below, and Mute and End interview buttons."
            width={1280}
            height={800}
            loading="lazy"
            className="mt-5 h-auto w-full rounded-md border"
          />
          <p className="mt-4">
            <Link
              href="/report?id=sample"
              className="text-primary font-semibold underline underline-offset-4"
            >
              See a sample marksheet
            </Link>
          </p>
        </section>
      </main>

      <footer className="text-muted-foreground mx-4 flex flex-wrap justify-between gap-2 border-t py-6 text-sm sm:mx-8 lg:mx-auto lg:max-w-[60rem]">
        <span>Voice by LiveKit Agents and Gemini Live</span>
        <a
          href="https://github.com/prafulla2121/interview-coach"
          className="underline underline-offset-4"
        >
          Source on GitHub
        </a>
      </footer>
    </>
  );
}
