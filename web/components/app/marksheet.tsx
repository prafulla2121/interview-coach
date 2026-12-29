'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CRITERIA, type Report, reportKey } from '@/lib/report';
import { ROLES, isRoleId } from '@/lib/roles';
import { SAMPLE_REPORT } from '@/lib/sample-report';

const SHORT: Record<(typeof CRITERIA)[number], string> = {
  clarity: 'Clarity',
  depth: 'Depth',
  correctness: 'Correct',
  examples: 'Examples',
};

const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const durationText = (sec: number) => `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s`;

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16 sm:px-8">
      <h1 className="wide text-3xl font-bold">{title}</h1>
      <p className="text-muted-foreground mt-3 max-w-[60ch]">{text}</p>
      <Link href="/" className="btn btn-primary mt-6">
        Start an interview
      </Link>
    </main>
  );
}

export function ReportView({ id }: { id?: string }) {
  // undefined = still reading localStorage, null = not found
  const [report, setReport] = useState<Report | null | undefined>(
    id === 'sample' ? SAMPLE_REPORT : undefined
  );

  useEffect(() => {
    if (!id || id === 'sample') return;
    try {
      const raw = localStorage.getItem(reportKey(id));
      setReport(raw ? (JSON.parse(raw) as Report) : null);
    } catch {
      setReport(null);
    }
  }, [id]);

  if (!id)
    return (
      <Empty
        title="No marksheet to show"
        text="Finish an interview and your marksheet will appear here. You can also look at the sample marksheet."
      />
    );
  if (report === undefined) return <main className="min-h-svh" aria-busy="true" />;
  if (report === null)
    return (
      <Empty
        title="Marksheet not found"
        text="Marksheets are saved only in the browser where you took the interview. This one is not in this browser."
      />
    );
  return <Marksheet report={report} />;
}

export function Marksheet({ report }: { report: Report }) {
  const roleTitle = isRoleId(report.role) ? ROLES[report.role].title : report.role;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">
      {report.sample && (
        <p className="bg-surface no-print mb-4 rounded-md border px-3 py-2 text-sm">
          <strong>Sample report.</strong> Made-up answers, to show what you get after an interview.
        </p>
      )}

      <article className="security-paper relative rounded-md border px-4 py-6 sm:px-10 sm:py-10">
        <header className="border-b-[3px] border-double pb-5">
          <p className="condensed text-muted-foreground font-semibold">
            Interview Coach{report.sample ? ' · Sample' : ''}
          </p>
          <h1 className="wide mt-1 pr-28 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Statement of marks
          </h1>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 sm:flex sm:gap-x-10">
            {[
              ['Role', roleTitle],
              ['Date', dateText(report.createdAt)],
              ['Duration', durationText(report.durationSec)],
            ].map(([k, v]) => (
              <div key={k} className="contents sm:block">
                <dt className="condensed text-muted-foreground">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div
            className="stamp absolute top-5 right-4 grid size-24 place-items-center rounded-full text-center sm:top-8 sm:right-10 sm:size-28"
            aria-label={`Grade ${report.grade}`}
            role="img"
          >
            <span>
              <span className="condensed block text-xs font-bold">Grade</span>
              <span className="wide block text-4xl leading-none font-black sm:text-5xl">
                {report.grade}
              </span>
            </span>
          </div>
        </header>

        <table className="marks mt-2 w-full border-collapse text-left">
          <caption className="sr-only">Marks for each question, out of 5 per criterion</caption>
          <thead>
            <tr className="condensed text-muted-foreground text-sm">
              <th scope="col" className="w-8 py-2 font-semibold">
                No.
              </th>
              <th scope="col" className="py-2 font-semibold">
                Question
              </th>
              {CRITERIA.map((c) => (
                <th key={c} scope="col" className="w-16 py-2 text-center font-semibold">
                  {SHORT[c]}
                  <span className="block text-xs font-normal">/ 5</span>
                </th>
              ))}
              <th scope="col" className="w-16 py-2 text-right font-semibold">
                Total
                <span className="block text-xs font-normal">/ 20</span>
              </th>
            </tr>
          </thead>
          {report.answers.map((a, i) => {
            const rowTotal = CRITERIA.reduce((sum, c) => sum + (a.scores[c] ?? 0), 0);
            return (
              <tbody key={i}>
                <tr className="q-row align-top">
                  <th
                    scope="row"
                    className="text-muted-foreground q-num border-b-0! pt-4 font-semibold tabular-nums max-sm:hidden"
                  >
                    {i + 1}
                  </th>
                  <td className="q-text border-b-0! pt-4 pr-4 font-semibold">
                    <span className="text-muted-foreground mr-1 sm:hidden">{i + 1}.</span>
                    {a.question}
                  </td>
                  {CRITERIA.map((c) => (
                    <td
                      key={c}
                      data-label={SHORT[c]}
                      className="border-b-0! pt-4 text-center text-lg tabular-nums max-sm:pt-3"
                    >
                      {a.scores[c]}
                    </td>
                  ))}
                  <td
                    data-label="Total"
                    className="border-b-0! pt-4 text-right text-lg font-bold tabular-nums max-sm:pt-3"
                  >
                    {rowTotal}
                  </td>
                </tr>
                <tr>
                  <td className="max-sm:hidden" />
                  <td colSpan={6} className="pt-1 pb-4 text-sm">
                    <p>{a.comment}</p>
                    <p className="text-muted-foreground mt-1">
                      <span className="text-foreground font-semibold">Tip: </span>
                      {a.tip}
                    </p>
                  </td>
                </tr>
              </tbody>
            );
          })}
          <tfoot>
            <tr className="total-row border-t-[3px] border-double [&>*]:border-b-0">
              <td className="max-sm:hidden" />
              <th
                scope="row"
                colSpan={5}
                className="wide py-4 pr-4 text-right font-bold max-sm:text-left"
              >
                Grand total
              </th>
              <td className="py-4 text-right text-2xl font-black tabular-nums">
                {report.total}
                <span className="text-muted-foreground text-base font-semibold">/{report.max}</span>
              </td>
            </tr>
          </tfoot>
        </table>

        <section className="mt-8 max-w-[70ch]">
          <h2 className="wide text-lg font-bold">Summary</h2>
          <p className="mt-1">{report.summary}</p>
        </section>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <section>
            <h2 className="wide text-lg font-bold">Strengths</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {report.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="wide text-lg font-bold">Things to improve</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {report.improve.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        </div>
      </article>

      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn btn-quiet" onClick={() => window.print()}>
          Print
        </button>
        <Link href="/" className="btn btn-primary">
          Practise again
        </Link>
      </div>
    </main>
  );
}
