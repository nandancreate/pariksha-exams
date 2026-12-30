"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SpecimenShowcase } from "./SpecimenShowcase";
import { showToast } from "./Toast";

export interface ExamTrackerRow {
  slug: string;
  name: string;
  board: string;
  level: "STATE_KA" | "CENTRAL";
  negativeMarkingRatio: string;
  officialUrl: string;
  year: number | null;
  status: string;
  applyStart: string | null;
  applyEnd: string | null;
  examDate: string | null;
}

const STORAGE_KEY = "exam-ledger:saved-exams";

const BOARDS = [
  "ALL",
  "KPSC",
  "KEA",
  "KSP",
  "UPSC",
  "SSC",
  "IBPS",
  "RRB",
] as const;

const STATUSES = [
  "ALL",
  "Application Open",
  "Notification Out",
  "Admit Card",
  "Exam Date",
  "Answer Key",
  "Result",
  "Upcoming",
  "Closed",
] as const;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatDeadlineCountdown(dateStr: string | null): {
  label: string;
  urgent: boolean;
} {
  if (!dateStr) return { label: "—", urgent: false };
  const target = new Date(`${dateStr}T23:59:59`);
  if (Number.isNaN(target.getTime())) return { label: "—", urgent: false };

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDay = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const diffDays = Math.round(
    (targetDay.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) return { label: "Closed", urgent: false };
  if (diffDays === 0) return { label: "Today", urgent: true };
  if (diffDays === 1) return { label: "1d left", urgent: true };
  return { label: `${diffDays}d left`, urgent: diffDays <= 7 };
}

function StatusBadge({ status }: { status: string }) {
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

export function ExamTrackerClient({
  initialRows,
}: {
  initialRows: ExamTrackerRow[];
}) {
  const [rows, setRows] = useState<ExamTrackerRow[]>(initialRows);
  const [level, setLevel] = useState<"ALL" | "STATE_KA" | "CENTRAL">("ALL");
  const [board, setBoard] = useState<string>("ALL");
  const [status, setStatus] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [poppedSlug, setPoppedSlug] = useState<string | null>(null);

  // Calendar state
  const [showCalendar, setShowCalendar] = useState(true);
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(3); // April 2026 (matches seed dates)
  const [calSelectedIso, setCalSelectedIso] = useState<string>("2026-04-10");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedSlugs(parsed.filter((x) => typeof x === "string"));
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function syncFromApi() {
      try {
        const res = await fetch("/api/exams");
        if (!res.ok) return;
        const data = await res.json();
        const items = Array.isArray(data) ? data : data.exams;
        if (!active || !Array.isArray(items) || items.length === 0) return;

        const mapped: ExamTrackerRow[] = items.map(
          (item: Record<string, unknown>) => {
            const cycle = (item.cycle ?? item.latestCycle ?? null) as Record<
              string,
              unknown
            > | null;
            return {
              slug: String(item.slug ?? ""),
              name: String(item.name ?? ""),
              board: String(item.board ?? ""),
              level: item.level === "CENTRAL" ? "CENTRAL" : "STATE_KA",
              negativeMarkingRatio: String(
                item.negativeMarkingRatio ?? "0.2500"
              ),
              officialUrl: String(item.officialUrl ?? "#"),
              year:
                typeof cycle?.year === "number"
                  ? cycle.year
                  : typeof item.year === "number"
                    ? item.year
                    : null,
              status: String(cycle?.status ?? item.status ?? "Upcoming"),
              applyStart:
                (cycle?.applyStart as string | null) ??
                (item.applyStart as string | null) ??
                null,
              applyEnd:
                (cycle?.applyEnd as string | null) ??
                (item.applyEnd as string | null) ??
                null,
              examDate:
                (cycle?.examDate as string | null) ??
                (item.examDate as string | null) ??
                null,
            };
          }
        );
        setRows(mapped);
      } catch {
        // Keep initialRows fallback silently
      }
    }
    syncFromApi();
    return () => {
      active = false;
    };
  }, []);

  function toggleSave(slug: string) {
    const willSave = !savedSlugs.includes(slug);
    setPoppedSlug(slug);
    window.setTimeout(() => setPoppedSlug(null), 350);
    showToast(willSave ? "Saved to tracker" : "Removed from saved");

    setSavedSlugs((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : [...prev, slug];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }

  const openCount = useMemo(
    () => rows.filter((r) => r.status === "Application Open").length,
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (level !== "ALL" && row.level !== level) return false;
      if (board !== "ALL" && row.board !== board) return false;
      if (status !== "ALL" && row.status !== status) return false;
      if (savedOnly && !savedSlugs.includes(row.slug)) return false;
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.board.toLowerCase().includes(q) &&
        !row.slug.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, level, board, status, savedOnly, savedSlugs, search]);

  // Calendar event map
  const calendarEventsMap = useMemo(() => {
    const map: Record<
      string,
      { exam: ExamTrackerRow; type: "apply_end" | "exam_date" }[]
    > = {};
    for (const r of rows) {
      if (r.applyEnd) {
        (map[r.applyEnd] = map[r.applyEnd] || []).push({
          exam: r,
          type: "apply_end",
        });
      }
      if (r.examDate) {
        (map[r.examDate] = map[r.examDate] || []).push({
          exam: r,
          type: "exam_date",
        });
      }
    }
    return map;
  }, [rows]);

  function shiftCalendarMonth(delta: number) {
    setCalMonth((m) => {
      const next = m + delta;
      if (next < 0) {
        setCalYear((y) => y - 1);
        return 11;
      }
      if (next > 11) {
        setCalYear((y) => y + 1);
        return 0;
      }
      return next;
    });
  }

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const ymPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-`;

  let monthEventDates = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${ymPrefix}${String(d).padStart(2, "0")}`;
    if (calendarEventsMap[iso]?.length) monthEventDates++;
  }

  const activeDateEvents = calendarEventsMap[calSelectedIso] ?? [];

  return (
    <div className="page-enter space-y-8">
      {/* Parallax Archival Masthead */}
      <section className="relative overflow-hidden rounded-[3px] border border-ink-rule bg-paper-card px-5 py-6 sm:px-7 dark:border-ink-darkRule dark:bg-paper-darkCard">
        <div
          data-parallax="0.12"
          className="archival-grid-bg pointer-events-none absolute -inset-8 opacity-80"
        />
        <div
          data-parallax="-0.06"
          className="pointer-events-none absolute right-6 top-4 hidden select-none font-mono text-[10px] tracking-[0.16em] text-ink-faint/60 sm:block"
        >
          INDEX // 12.2958° N, 76.6394° E · FY 2026–27
        </div>

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-muted">
              <span className="signal-pulse h-1.5 w-1.5 rounded-full bg-signal dark:bg-emerald-400" />
              <span className="font-medium text-signal dark:text-emerald-400">
                {openCount} application{openCount === 1 ? "" : "s"} open
              </span>
              <span>·</span>
              <span className="tabular-nums">{rows.length} exams indexed</span>
              <span>·</span>
              <span>KA / IN</span>
            </div>
            <h1 className="text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-[28px]">
              Karnataka &amp; Central Exam Ledger
            </h1>
            <p className="max-w-xl text-xs text-ink-muted sm:text-[13px]">
              Official notification cycles, verified final answer keys, and
              bilingual Kannada–English previous year question papers.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 text-xs">
            <Link
              href="/eligibility"
              className="group font-medium text-ink-muted underline decoration-ink-rule underline-offset-4 transition-colors hover:text-ink hover:decoration-current dark:decoration-ink-darkRule dark:hover:text-[#F2F1EC]"
            >
              Age &amp; Eligibility <span className="arrow-nudge">→</span>
            </Link>
            <Link
              href="/pyq"
              data-cursor="ARCHIVE"
              className="magnetic-btn inline-flex h-9 items-center rounded-[3px] bg-ink px-4 font-medium text-paper hover:opacity-90 dark:bg-[#F2F1EC] dark:text-ink"
            >
              Browse PYQs
            </Link>
          </div>
        </div>
      </section>

      {/* Flat Filter Strip */}
      <section
        data-reveal
        className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-4 border-r border-ink-rule pr-4 text-xs dark:border-ink-darkRule">
            {(
              [
                { value: "ALL", label: "All" },
                { value: "STATE_KA", label: "Karnataka" },
                { value: "CENTRAL", label: "Central" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setLevel(tab.value)}
                className={
                  level === tab.value
                    ? "font-semibold text-ink underline decoration-2 underline-offset-4 dark:text-[#F2F1EC]"
                    : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                }
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter exam or board..."
            className="h-8 w-full rounded-[3px] border border-ink-rule bg-paper-card px-2.5 text-xs placeholder:text-ink-faint focus:border-ink sm:w-56 dark:border-ink-darkRule dark:bg-paper-darkCard dark:focus:border-[#F2F1EC]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by board"
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            className="archival-select h-8 rounded-[3px] border border-ink-rule bg-paper-card pl-2.5 text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
          >
            {BOARDS.map((b) => (
              <option key={b} value={b}>
                {b === "ALL" ? "Board: All" : b}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="archival-select h-8 rounded-[3px] border border-ink-rule bg-paper-card pl-2.5 text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "ALL" ? "Status: All" : s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            aria-pressed={savedOnly}
            className={`h-8 rounded-[3px] border px-2.5 font-mono text-xs transition-colors ${
              savedOnly
                ? "border-ink bg-paper-card text-ink dark:border-[#F2F1EC] dark:text-[#F2F1EC]"
                : "border-ink-rule bg-paper-card text-ink-muted hover:text-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:text-[#F2F1EC]"
            }`}
          >
            Saved [<span className="tabular-nums">{savedSlugs.length}</span>]
          </button>

          <button
            type="button"
            id="btn-toggle-calendar"
            onClick={() => setShowCalendar((prev) => !prev)}
            aria-pressed={showCalendar}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[3px] border px-2.5 font-mono text-xs transition-colors ${
              showCalendar
                ? "border-ink bg-ink text-paper dark:border-[#F2F1EC] dark:bg-[#F2F1EC] dark:text-ink"
                : "border-ink-rule bg-paper-card text-ink-muted hover:text-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:text-[#F2F1EC]"
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <span>Calendar</span>
          </button>
        </div>
      </section>

      {/* Tracker Grid: Ledger Table + Collapsible Exam Schedule Calendar */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section
          data-reveal
          className={`${
            showCalendar ? "lg:col-span-8" : "lg:col-span-12"
          } overflow-x-auto border-b border-t border-ink-rule bg-paper-card transition-all duration-300 dark:border-ink-darkRule dark:bg-paper-darkCard`}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-ink-rule font-mono text-[10px] uppercase tracking-[0.08em] text-ink-faint dark:border-ink-darkRule">
                <th className="w-8 py-2.5 pl-3 pr-2"></th>
                <th className="min-w-[180px] px-2 py-2.5">Exam</th>
                <th className="px-2 py-2.5">Board</th>
                <th className="px-2 py-2.5">Status</th>
                <th className="whitespace-nowrap px-2 py-2.5">Apply End</th>
                <th className="whitespace-nowrap px-2 py-2.5">Exam Date</th>
                <th className="py-2.5 pl-2 pr-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-rule/70 text-[13px] dark:divide-ink-darkRule/70">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center font-mono text-xs text-ink-faint"
                  >
                    No exams match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((exam) => {
                  const isSaved = savedSlugs.includes(exam.slug);
                  const countdown = formatDeadlineCountdown(exam.applyEnd);
                  return (
                    <tr
                      key={exam.slug}
                      className="group transition-colors hover:bg-paper/70 dark:hover:bg-paper-darkSubtle/60"
                    >
                      <td className="py-3 pl-3 pr-2">
                        <button
                          type="button"
                          onClick={() => toggleSave(exam.slug)}
                          aria-label={
                            isSaved
                              ? `Remove ${exam.name} from saved`
                              : `Save ${exam.name}`
                          }
                          aria-pressed={isSaved}
                          className={`text-sm leading-none transition-transform ${
                            poppedSlug === exam.slug ? "animate-pop" : ""
                          } ${
                            isSaved
                              ? "text-ink dark:text-[#F2F1EC]"
                              : "text-ink-faint hover:text-ink dark:hover:text-[#F2F1EC]"
                          }`}
                        >
                          {isSaved ? "★" : "☆"}
                        </button>
                      </td>
                      <td className="px-2 py-3">
                        <Link
                          href={`/exams/${encodeURIComponent(exam.slug)}`}
                          className="font-medium leading-snug text-ink hover:underline underline-offset-4 dark:text-[#F2F1EC]"
                        >
                          {exam.name}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-ink-faint">
                          <span>
                            {exam.level === "STATE_KA"
                              ? "Karnataka"
                              : "Central"}
                          </span>
                          <span>·</span>
                          <a
                            href={exam.officialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-ink dark:hover:text-[#F2F1EC]"
                          >
                            Portal ↗
                          </a>
                        </div>
                      </td>
                      <td className="px-2 py-3 font-mono text-xs text-ink-muted">
                        {exam.board}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-xs">
                        <StatusBadge status={exam.status} />
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 font-mono text-xs tabular-nums">
                        <div>{exam.applyEnd ?? "—"}</div>
                        {countdown.label !== "—" && (
                          <div
                            className={`text-[10px] ${
                              countdown.urgent
                                ? "text-signal dark:text-emerald-400"
                                : "text-ink-faint"
                            }`}
                          >
                            {countdown.label}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 font-mono text-xs tabular-nums text-ink-muted">
                        {exam.examDate ?? "—"}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-2 pr-3 text-right">
                        <div className="inline-flex items-center gap-3 font-mono text-[11px]">
                          {exam.applyEnd || exam.examDate ? (
                            <a
                              href={`/api/exams/${encodeURIComponent(exam.slug)}/ics`}
                              download={`${exam.slug}.ics`}
                              onClick={() =>
                                showToast(`Exported ${exam.board} .ics reminder`)
                              }
                              className="text-ink-faint transition-colors hover:text-ink dark:hover:text-[#F2F1EC]"
                            >
                              .ics
                            </a>
                          ) : (
                            <span
                              title="Dates TBA"
                              className="cursor-not-allowed text-ink-faint/40"
                            >
                              —
                            </span>
                          )}
                          <Link
                            href={`/pyq?exam=${encodeURIComponent(exam.slug)}`}
                            data-cursor="PYQS"
                            className="font-medium text-ink underline-offset-4 hover:underline dark:text-[#F2F1EC]"
                          >
                            PYQs <span className="arrow-nudge">→</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>

        {showCalendar && (
          <aside
            id="tracker-calendar-panel"
            data-reveal
            style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
            className="space-y-4 rounded-[3px] border border-ink-rule bg-paper-card p-4 lg:col-span-4 dark:border-ink-darkRule dark:bg-paper-darkCard"
          >
            <div className="flex items-center justify-between border-b border-ink-rule pb-3 dark:border-ink-darkRule">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                Exam Schedule
              </span>
              <div className="flex items-center gap-3 font-mono text-[10px] text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal dark:bg-emerald-400" />
                  Apply End
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal-rust" />
                  Exam
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftCalendarMonth(-1)}
                title="Previous month"
                aria-label="Previous month"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-ink-rule text-ink-muted transition-colors hover:border-ink hover:text-ink sm:h-7 sm:w-7 dark:border-ink-darkRule dark:hover:border-[#F2F1EC] dark:hover:text-[#F2F1EC]"
              >
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <span
                id="cal-month-label"
                className="text-sm font-semibold tracking-tight tabular-nums"
              >
                {MONTHS[calMonth]} {calYear}
              </span>
              <button
                type="button"
                onClick={() => shiftCalendarMonth(1)}
                title="Next month"
                aria-label="Next month"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-ink-rule text-ink-muted transition-colors hover:border-ink hover:text-ink sm:h-7 sm:w-7 dark:border-ink-darkRule dark:hover:border-[#F2F1EC] dark:hover:text-[#F2F1EC]"
              >
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="grid grid-cols-7 text-center font-mono text-[10px] uppercase text-ink-faint">
                <span>Su</span>
                <span>Mo</span>
                <span>Tu</span>
                <span>We</span>
                <span>Th</span>
                <span>Fr</span>
                <span>Sa</span>
              </div>
              <div id="cal-grid" className="grid grid-cols-7 gap-1 text-center">
                {Array.from({ length: firstDay }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-8" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const d = idx + 1;
                  const iso = `${ymPrefix}${String(d).padStart(2, "0")}`;
                  const evs = calendarEventsMap[iso] ?? [];
                  const selected = iso === calSelectedIso;
                  const hasApply = evs.some((x) => x.type === "apply_end");
                  const hasExam = evs.some((x) => x.type === "exam_date");

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setCalSelectedIso(iso)}
                      className={`flex h-9 flex-col items-center justify-center gap-0.5 rounded-[3px] font-mono text-[11px] tabular-nums transition-colors sm:h-8 ${
                        selected
                          ? "bg-ink font-semibold text-paper dark:bg-[#F2F1EC] dark:text-ink"
                          : "text-ink hover:bg-paper dark:text-[#F2F1EC] dark:hover:bg-paper-darkSubtle"
                      }`}
                    >
                      <span>{d}</span>
                      <span className="flex h-1 items-center gap-0.5">
                        {hasApply && (
                          <span
                            className={`h-1 w-1 rounded-full ${
                              selected
                                ? "bg-emerald-300 dark:bg-signal"
                                : "bg-signal dark:bg-emerald-400"
                            }`}
                          />
                        )}
                        {hasExam && (
                          <span className="h-1 w-1 rounded-full bg-signal-rust" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-ink-rule pt-3 dark:border-ink-darkRule">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span
                  id="cal-selected-label"
                  className="tabular-nums text-ink-muted"
                >
                  {calSelectedIso}
                </span>
                <span id="cal-month-count" className="text-ink-faint">
                  {monthEventDates} date{monthEventDates === 1 ? "" : "s"} this
                  month
                </span>
              </div>
              <div id="cal-agenda" className="space-y-2">
                {activeDateEvents.length === 0 ? (
                  <p className="text-xs text-ink-faint">
                    No application deadlines or exam dates on {calSelectedIso}.
                  </p>
                ) : (
                  activeDateEvents.map((item, idx) => (
                    <div
                      key={`${item.exam.slug}-${item.type}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-[3px] border border-ink-rule bg-paper p-2.5 dark:border-ink-darkRule dark:bg-paper-dark"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium">
                          {item.exam.name}
                        </div>
                        <div
                          className={`font-mono text-[10px] ${
                            item.type === "apply_end"
                              ? "text-signal dark:text-emerald-400"
                              : "text-signal-rust"
                          }`}
                        >
                          {item.type === "apply_end"
                            ? "APPLY DEADLINE"
                            : "EXAM DATE"}{" "}
                          · {item.exam.board}
                        </div>
                      </div>
                      <Link
                        href={`/pyq?exam=${encodeURIComponent(item.exam.slug)}`}
                        className="shrink-0 font-mono text-[10px] text-ink-muted underline underline-offset-2 hover:text-ink dark:hover:text-[#F2F1EC]"
                      >
                        PYQs →
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-faint">
        <span className="tabular-nums">
          {filtered.length} of {rows.length} exams
        </span>
        <span>
          Dates verified against official KPSC, KEA, KSP, UPSC &amp; SSC
          calendars
        </span>
      </div>

      {/* Media Showcase: Digitized Specimens */}
      <SpecimenShowcase />
    </div>
  );
}
