import { getExamDetailBySlug } from "@/lib/data";
import { getBaseUrl, safeJsonLd } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getExamDetailBySlug(slug);
  if (!detail) {
    return {
      title: "Exam Not Found — PARIKSHA",
    };
  }
  const { exam, cycles } = detail;
  const latest = cycles[0];
  const statusPart = latest ? ` (${latest.year} · ${latest.status})` : "";
  return {
    title: `${exam.name}${statusPart} — PARIKSHA`,
    description: `Official lifecycle dates, exam pattern, category-wise cutoffs, syllabus, and year-wise PYQs for ${exam.name} (${exam.board}).`,
  };
}

function StatusDot({ status }: { status: string }) {
  if (status === "Application Open") {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-signal dark:text-emerald-400">
        <span className="signal-pulse h-1.5 w-1.5 rounded-full bg-current" />
        {status}
      </span>
    );
  }
  if (
    status === "Notification Out" ||
    status === "Admit Card" ||
    status === "Exam Date"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-signal-rust">
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {status}
      </span>
    );
  }
  return <span className="text-ink-muted">{status}</span>;
}

export default async function ExamDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getExamDetailBySlug(slug);

  if (!detail) {
    notFound();
  }

  const { exam, cycles, papers, reference } = detail;
  const activeCycle = cycles[0] ?? null;
  const baseUrl = getBaseUrl();
  const examPageUrl = `${baseUrl}/exams/${exam.slug}`;

  const eventStartDate =
    activeCycle?.examDate ??
    activeCycle?.applyStart ??
    activeCycle?.notificationDate ??
    undefined;
  const eventEndDate =
    activeCycle?.examDate && eventStartDate === activeCycle.examDate
      ? activeCycle.examDate
      : activeCycle?.applyEnd &&
          (!eventStartDate || activeCycle.applyEnd >= eventStartDate)
        ? activeCycle.applyEnd
        : eventStartDate;

  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: activeCycle ? `${exam.name} (${activeCycle.year})` : exam.name,
    description: `Official recruitment lifecycle, application deadlines, and exam schedule for ${exam.name} conducted by ${exam.board}.`,
    url: examPageUrl,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus:
      activeCycle?.status === "Closed"
        ? "https://schema.org/EventCompleted"
        : "https://schema.org/EventScheduled",
    ...(eventStartDate ? { startDate: eventStartDate } : {}),
    ...(eventEndDate ? { endDate: eventEndDate } : {}),
    location: {
      "@type": "Place",
      name:
        exam.level === "STATE_KA"
          ? "Karnataka Examination Centres"
          : "All India Examination Centres",
      address: {
        "@type": "PostalAddress",
        addressCountry: "IN",
        ...(exam.level === "STATE_KA" ? { addressRegion: "KA" } : {}),
      },
    },
    organizer: {
      "@type": "Organization",
      name: exam.board,
      url: exam.officialUrl,
    },
  };

  return (
    <div className="page-enter space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(eventJsonLd) }}
      />
      <section className="flex flex-col justify-between gap-4 border-b border-ink-rule pb-6 sm:flex-row sm:items-end dark:border-ink-darkRule">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
            <Link
              href="/"
              className="hover:text-ink hover:underline dark:hover:text-[#F2F1EC]"
            >
              Tracker
            </Link>
            <span>/</span>
            <span>{exam.board}</span>
            <span>/</span>
            <span>{exam.level === "STATE_KA" ? "Karnataka" : "Central"}</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em]">
            {exam.name}
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-ink-muted">
            Negative Marking: -{exam.negativeMarkingRatio} ·{" "}
            <a
              href={exam.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="text-ink underline underline-offset-4 dark:text-[#F2F1EC]"
            >
              Official Portal ↗
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <a
            href={`/api/exams/${encodeURIComponent(exam.slug)}/ics`}
            download={`${exam.slug}.ics`}
            className="inline-flex h-8 items-center rounded-[3px] border border-ink-rule bg-paper-card px-3.5 font-mono font-medium hover:border-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:border-[#F2F1EC]"
          >
            Download .ics
          </a>
          <Link
            href="/eligibility"
            className="inline-flex h-8 items-center rounded-[3px] border border-ink-rule bg-paper-card px-3.5 font-medium hover:border-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:border-[#F2F1EC]"
          >
            Check Eligibility
          </Link>
          <Link
            href={`/pyq?exam=${encodeURIComponent(exam.slug)}`}
            className="inline-flex h-8 items-center rounded-[3px] bg-ink px-3.5 font-medium text-paper hover:opacity-90 dark:bg-[#F2F1EC] dark:text-ink"
          >
            Practice PYQs
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Recruitment Lifecycle Cycles
        </h2>
        <div className="overflow-x-auto border-b border-t border-ink-rule bg-paper-card dark:border-ink-darkRule dark:bg-paper-darkCard">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink-rule font-mono text-[10px] uppercase tracking-wider text-ink-faint dark:border-ink-darkRule">
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notification</th>
                <th className="px-4 py-3">Apply Start</th>
                <th className="px-4 py-3">Apply End</th>
                <th className="px-4 py-3">Exam Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-rule/70 dark:divide-ink-darkRule/70">
              {cycles.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center font-mono text-xs text-ink-faint"
                  >
                    No exam cycles recorded yet.
                  </td>
                </tr>
              ) : (
                cycles.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-paper/60 dark:hover:bg-paper-darkSubtle/50"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums">
                      {c.year}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <StatusDot status={c.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {c.notificationDate ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {c.applyStart ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {c.applyEnd ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {c.examDate ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {reference && (
        <>
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Exam Pattern
              </h2>
              <span className="font-mono text-xs text-ink-muted">
                Languages: {reference.pattern.languages.join(", ")} ·{" "}
                {reference.pattern.negativeMarking}
              </span>
            </div>
            <div className="overflow-x-auto border-b border-t border-ink-rule bg-paper-card dark:border-ink-darkRule dark:bg-paper-darkCard">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-rule font-mono text-[10px] uppercase tracking-wider text-ink-faint dark:border-ink-darkRule">
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Papers</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Max Marks</th>
                    <th className="px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-rule/70 dark:divide-ink-darkRule/70">
                  {reference.pattern.stages.map((st) => (
                    <tr
                      key={st.stage}
                      className="hover:bg-paper/60 dark:hover:bg-paper-darkSubtle/50"
                    >
                      <td className="px-4 py-3 font-medium">{st.stage}</td>
                      <td className="px-4 py-3 text-xs">{st.papers}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                        {st.durationMinutes > 0
                          ? `${st.durationMinutes} min`
                          : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        {st.maxMarks}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {st.notes ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Category-Wise Cutoffs
            </h2>
            <div className="overflow-x-auto border-b border-t border-ink-rule bg-paper-card dark:border-ink-darkRule dark:bg-paper-darkCard">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-rule font-mono text-[10px] uppercase tracking-wider text-ink-faint dark:border-ink-darkRule">
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Cutoff Marks</th>
                    <th className="px-4 py-3">Max Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-rule/70 dark:divide-ink-darkRule/70">
                  {reference.cutoffs.map((row, idx) => (
                    <tr
                      key={`${row.year}-${row.stage}-${row.category}-${idx}`}
                      className="hover:bg-paper/60 dark:hover:bg-paper-darkSubtle/50"
                    >
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                        {row.year}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-ink-muted">
                        {row.stage}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-signal dark:text-emerald-400">
                        {row.category}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold tabular-nums">
                        {row.cutoffMarks}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-ink-muted">
                        {row.maxMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Syllabus Outline
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {reference.syllabus.map((sec, idx) => (
                <div
                  key={`${sec.stage}-${sec.paper}-${idx}`}
                  className="rounded-[3px] border border-ink-rule bg-paper-card p-4 dark:border-ink-darkRule dark:bg-paper-darkCard"
                >
                  <div className="border-b border-ink-rule pb-2 dark:border-ink-darkRule">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      {sec.stage}
                    </span>
                    <h3 className="text-sm font-semibold">{sec.paper}</h3>
                  </div>
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-ink-muted">
                    {sec.topics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="space-y-3">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Linked Year-Wise PYQs ({papers.length})
        </h2>
        <div className="divide-y divide-ink-rule/70 rounded-[3px] border border-ink-rule bg-paper-card dark:divide-ink-darkRule/70 dark:border-ink-darkRule dark:bg-paper-darkCard">
          {papers.length === 0 ? (
            <div className="px-4 py-6 text-center font-mono text-xs text-ink-faint">
              No PYQ papers indexed for this exam yet.
            </div>
          ) : (
            papers.map((paper) => (
              <div
                key={paper.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {paper.year}
                  </span>
                  <span className="text-sm font-medium">
                    {paper.stage}
                    {paper.shift ? ` · ${paper.shift}` : ""}
                  </span>
                  <span className="rounded-[2px] border border-ink-rule px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted dark:border-ink-darkRule">
                    {paper.language === "bilingual"
                      ? "EN + KN"
                      : paper.language.toUpperCase()}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-ink-faint">
                    {paper.questionCount} Qs
                  </span>
                </div>

                <div className="flex items-center gap-4 font-mono text-[11px]">
                  <Link
                    href={`/pyq/${paper.id}`}
                    className="text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                  >
                    Reader
                  </Link>
                  <Link
                    href={`/pyq/${paper.id}?mode=mock`}
                    className="font-medium text-ink underline underline-offset-4 dark:text-[#F2F1EC]"
                  >
                    Attempt CBT →
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
