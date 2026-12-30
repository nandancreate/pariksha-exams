"use client";

import type {
  CentralCategory,
  EducationLevel,
  EligibilityCheckResult,
  EligibilityInput,
  KarnatakaCadre,
  KarnatakaCategory,
} from "@/lib/eligibility";
import type { ExamLevel } from "@/lib/types";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const KA_CATEGORIES: { value: KarnatakaCategory; label: string }[] = [
  { value: "GM", label: "GM (General Merit)" },
  { value: "2A", label: "Category 2A (+3 yrs)" },
  { value: "2B", label: "Category 2B (+3 yrs)" },
  { value: "3A", label: "Category 3A (+3 yrs)" },
  { value: "3B", label: "Category 3B (+3 yrs)" },
  { value: "SC", label: "SC (+5 yrs)" },
  { value: "ST", label: "ST (+5 yrs)" },
];

const CENTRAL_CATEGORIES: { value: CentralCategory; label: string }[] = [
  { value: "UR", label: "UR (Unreserved)" },
  { value: "OBC", label: "OBC Non-Creamy (+3 yrs)" },
  { value: "EWS", label: "EWS (General)" },
  { value: "SC", label: "SC (+5 yrs)" },
  { value: "ST", label: "ST (+5 yrs)" },
];

const QUALIFICATIONS: { value: EducationLevel; label: string }[] = [
  { value: "SSLC_10", label: "SSLC / 10th" },
  { value: "PUC_12", label: "PUC / 12th" },
  { value: "DIPLOMA", label: "Diploma" },
  { value: "GRADUATE", label: "Graduate" },
  { value: "POST_GRADUATE", label: "Post-Graduate" },
];

const DOB_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatDobDisplay(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d} / ${m} / ${y}`;
}

export function EligibilityCheckerClient() {
  const [jurisdiction, setJurisdiction] = useState<ExamLevel>("STATE_KA");
  const [cadre, setCadre] = useState<KarnatakaCadre>("RPC");
  const [kaCategory, setKaCategory] = useState<KarnatakaCategory>("GM");
  const [centralCategory, setCentralCategory] = useState<CentralCategory>("UR");
  const [dateOfBirth, setDateOfBirth] = useState<string>("1998-06-15");
  const [education, setEducation] = useState<EducationLevel>("GRADUATE");
  const [isPwd, setIsPwd] = useState(false);
  const [isExServiceman, setIsExServiceman] = useState(false);
  const [isRuralOrKannadaMedium, setIsRuralOrKannadaMedium] = useState(false);

  // Custom DOB Popover state
  const dobWrapRef = useRef<HTMLDivElement>(null);
  const [dobOpen, setDobOpen] = useState(false);
  const [dobViewYear, setDobViewYear] = useState(1998);
  const [dobViewMonth, setDobViewMonth] = useState(5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<EligibilityCheckResult[] | null>(null);
  const [summary, setSummary] = useState<{
    totalChecked: number;
    eligibleCount: number;
  } | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        dobWrapRef.current &&
        !dobWrapRef.current.contains(e.target as Node)
      ) {
        setDobOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setDobOpen(false);
    }
    document.addEventListener("click", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("click", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  function openDobPopover() {
    if (!dobOpen) {
      const [y, m] = dateOfBirth.split("-").map(Number);
      if (y && m) {
        setDobViewYear(y);
        setDobViewMonth(m - 1);
      }
    }
    setDobOpen((prev) => !prev);
  }

  function shiftDobMonth(delta: number) {
    setDobViewMonth((m) => {
      let nextM = m + delta;
      let nextY = dobViewYear;
      if (nextM < 0) {
        nextM = 11;
        nextY--;
      } else if (nextM > 11) {
        nextM = 0;
        nextY++;
      }
      setDobViewYear(Math.max(1965, Math.min(2012, nextY)));
      return nextM;
    });
  }

  const dobFirstDay = new Date(dobViewYear, dobViewMonth, 1).getDay();
  const dobDaysInMonth = new Date(dobViewYear, dobViewMonth + 1, 0).getDate();

  const activeCategory =
    jurisdiction === "STATE_KA" ? kaCategory : centralCategory;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload: EligibilityInput = {
      jurisdiction,
      category: activeCategory,
      dateOfBirth,
      education,
      isPwd,
      isExServiceman,
      isRuralOrKannadaMedium:
        jurisdiction === "STATE_KA" ? isRuralOrKannadaMedium : false,
      cadre: jurisdiction === "STATE_KA" ? cadre : undefined,
    };

    try {
      const res = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to evaluate eligibility.");
        setResults(null);
        setSummary(null);
        return;
      }

      setResults(data.results ?? []);
      setSummary(data.summary ?? null);
    } catch {
      setError("Network error while checking eligibility.");
      setResults(null);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }

  const dobYears: number[] = [];
  for (let y = 2012; y >= 1965; y--) dobYears.push(y);

  return (
    <div className="page-enter space-y-6">
      <div className="border-b border-ink-rule pb-5 dark:border-ink-darkRule">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          Eligibility Checker
        </h1>
        <p className="mt-1.5 text-xs text-ink-muted">
          Age relaxation and qualification matrix for Karnataka State (GM /
          2A–3B / SC / ST) and Central Govt (UR / OBC / EWS / SC / ST) exams.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-[3px] border border-ink-rule bg-paper-card p-5 lg:col-span-5 dark:border-ink-darkRule dark:bg-paper-darkCard"
        >
          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Jurisdiction
            </label>
            <div className="grid grid-cols-2 overflow-hidden rounded-[3px] border border-ink-rule text-xs dark:border-ink-darkRule">
              <button
                type="button"
                onClick={() => setJurisdiction("STATE_KA")}
                className={`py-2 font-medium transition-colors ${
                  jurisdiction === "STATE_KA"
                    ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                    : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                }`}
              >
                Karnataka State
              </button>
              <button
                type="button"
                onClick={() => setJurisdiction("CENTRAL")}
                className={`py-2 font-medium transition-colors ${
                  jurisdiction === "CENTRAL"
                    ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                    : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                }`}
              >
                Central Govt
              </button>
            </div>
          </div>

          {jurisdiction === "STATE_KA" && (
            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Article 371(J) Cadre
              </label>
              <div className="grid grid-cols-2 overflow-hidden rounded-[3px] border border-ink-rule text-xs dark:border-ink-darkRule">
                <button
                  type="button"
                  onClick={() => setCadre("RPC")}
                  className={`py-2 font-medium transition-colors ${
                    cadre === "RPC"
                      ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                      : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                  }`}
                >
                  RPC (Residual)
                </button>
                <button
                  type="button"
                  onClick={() => setCadre("HK")}
                  className={`py-2 font-medium transition-colors ${
                    cadre === "HK"
                      ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                      : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                  }`}
                >
                  HK (371J Kalyana)
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="category-select"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Category ({jurisdiction === "STATE_KA" ? "Karnataka" : "Central"})
            </label>
            {jurisdiction === "STATE_KA" ? (
              <select
                id="category-select"
                value={kaCategory}
                onChange={(e) =>
                  setKaCategory(e.target.value as KarnatakaCategory)
                }
                className="archival-select h-9 w-full rounded-[3px] border border-ink-rule bg-transparent px-2.5 text-xs dark:border-ink-darkRule"
              >
                {KA_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : (
              <select
                id="category-select"
                value={centralCategory}
                onChange={(e) =>
                  setCentralCategory(e.target.value as CentralCategory)
                }
                className="archival-select h-9 w-full rounded-[3px] border border-ink-rule bg-transparent px-2.5 text-xs dark:border-ink-darkRule"
              >
                {CENTRAL_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Custom Minimalist DOB Popover */}
            <div
              id="dob-picker-wrap"
              ref={dobWrapRef}
              className="relative space-y-1.5"
            >
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Date of Birth
              </label>
              <input id="elig-dob" type="hidden" value={dateOfBirth} />
              <button
                type="button"
                id="dob-trigger"
                onClick={openDobPopover}
                aria-expanded={dobOpen}
                className="inline-flex h-9 w-full items-center justify-between rounded-[3px] border border-ink-rule bg-transparent px-2.5 font-mono text-xs tabular-nums transition-colors hover:border-ink/60 dark:border-ink-darkRule dark:hover:border-white/40"
              >
                <span id="dob-display">{formatDobDisplay(dateOfBirth)}</span>
                <svg
                  className="h-3.5 w-3.5 text-ink-muted"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </button>

              {dobOpen && (
                <div
                  id="dob-popover"
                  className="absolute left-0 top-full z-30 mt-1.5 w-64 max-w-[calc(100vw-2rem)] space-y-3 rounded-[3px] border border-ink-rule bg-paper-card p-3 shadow-[0_12px_32px_rgba(0,0,0,0.12)] dark:border-ink-darkRule dark:bg-paper-darkCard"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => shiftDobMonth(-1)}
                      title="Previous month"
                      aria-label="Previous DOB month"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-ink-rule text-ink-muted transition-colors hover:border-ink hover:text-ink sm:h-7 sm:w-7 dark:border-ink-darkRule dark:hover:border-[#F2F1EC] dark:hover:text-[#F2F1EC]"
                    >
                      <svg
                        className="h-3 w-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path d="m15 18-6-6 6-6" />
                      </svg>
                    </button>
                    <div className="flex flex-1 items-center gap-1">
                      <select
                        id="dob-month-sel"
                        aria-label="DOB Month"
                        value={dobViewMonth}
                        onChange={(e) =>
                          setDobViewMonth(Number(e.target.value))
                        }
                        className="archival-select h-7 flex-1 rounded-[2px] border border-ink-rule bg-transparent pl-2 text-[11px] font-medium dark:border-ink-darkRule"
                      >
                        {DOB_MONTHS.map((m, idx) => (
                          <option key={m} value={idx}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <select
                        id="dob-year-sel"
                        aria-label="DOB Year"
                        value={dobViewYear}
                        onChange={(e) => setDobViewYear(Number(e.target.value))}
                        className="archival-select h-7 w-[4.4rem] rounded-[2px] border border-ink-rule bg-transparent pl-2 font-mono text-[11px] tabular-nums dark:border-ink-darkRule"
                      >
                        {dobYears.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => shiftDobMonth(1)}
                      title="Next month"
                      aria-label="Next DOB month"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-ink-rule text-ink-muted transition-colors hover:border-ink hover:text-ink sm:h-7 sm:w-7 dark:border-ink-darkRule dark:hover:border-[#F2F1EC] dark:hover:text-[#F2F1EC]"
                    >
                      <svg
                        className="h-3 w-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="grid grid-cols-7 text-center font-mono text-[10px] uppercase text-ink-faint">
                      <span>Su</span>
                      <span>Mo</span>
                      <span>Tu</span>
                      <span>We</span>
                      <span>Th</span>
                      <span>Fr</span>
                      <span>Sa</span>
                    </div>
                    <div
                      id="dob-grid"
                      className="grid grid-cols-7 gap-0.5 text-center"
                    >
                      {Array.from({ length: dobFirstDay }).map((_, idx) => (
                        <div key={`e-${idx}`} className="h-7" />
                      ))}
                      {Array.from({ length: dobDaysInMonth }).map((_, idx) => {
                        const d = idx + 1;
                        const iso = `${dobViewYear}-${String(dobViewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                        const active = iso === dateOfBirth;
                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => {
                              setDateOfBirth(iso);
                              setDobOpen(false);
                            }}
                            className={`flex h-8 w-full items-center justify-center rounded-[2px] font-mono text-[11px] tabular-nums transition-colors sm:h-7 ${
                              active
                                ? "bg-ink font-semibold text-paper dark:bg-[#F2F1EC] dark:text-ink"
                                : "text-ink hover:bg-paper dark:text-[#F2F1EC] dark:hover:bg-paper-darkSubtle"
                            }`}
                          >
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-ink-rule pt-2 font-mono text-[10px] dark:border-ink-darkRule">
                    <span className="text-ink-faint">DD / MM / YYYY</span>
                    <button
                      type="button"
                      onClick={() => setDobOpen(false)}
                      className="px-2 py-1 uppercase text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="qualification-select"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
              >
                Qualification
              </label>
              <select
                id="qualification-select"
                value={education}
                onChange={(e) => setEducation(e.target.value as EducationLevel)}
                className="archival-select h-9 w-full rounded-[3px] border border-ink-rule bg-transparent px-2.5 text-xs dark:border-ink-darkRule"
              >
                {QUALIFICATIONS.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1 border-t border-ink-rule pt-3 text-xs text-ink-muted dark:border-ink-darkRule">
            <label className="flex cursor-pointer items-center gap-2 py-1">
              <input
                type="checkbox"
                checked={isPwd}
                onChange={(e) => setIsPwd(e.target.checked)}
                className="accent-ink dark:accent-[#F2F1EC]"
              />
              <span>PwBD / Divyangjan (+10 yrs)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 py-1">
              <input
                type="checkbox"
                checked={isExServiceman}
                onChange={(e) => setIsExServiceman(e.target.checked)}
                className="accent-ink dark:accent-[#F2F1EC]"
              />
              <span>Ex-Serviceman</span>
            </label>
            {jurisdiction === "STATE_KA" && (
              <label className="flex cursor-pointer items-center gap-2 py-1">
                <input
                  type="checkbox"
                  checked={isRuralOrKannadaMedium}
                  onChange={(e) =>
                    setIsRuralOrKannadaMedium(e.target.checked)
                  }
                  className="accent-ink dark:accent-[#F2F1EC]"
                />
                <span>Rural / Kannada Medium Quota</span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="magnetic-btn h-9 w-full rounded-[3px] bg-ink text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50 dark:bg-[#F2F1EC] dark:text-ink"
          >
            {loading ? "Calculating..." : "Calculate Eligibility"}
          </button>
        </form>

        <div
          id="elig-results"
          className="border-b border-t border-ink-rule bg-paper-card lg:col-span-7 dark:border-ink-darkRule dark:bg-paper-darkCard"
        >
          {error && (
            <div className="p-6 font-mono text-xs text-signal-rust">
              {error}
            </div>
          )}

          {!error && !results && (
            <div className="p-8 font-mono text-xs text-ink-muted">
              Enter your Date of Birth and Category, then click Calculate
              Eligibility to see matching exams.
            </div>
          )}

          {!error && results && (
            <>
              <div className="flex items-center justify-between border-b border-ink-rule px-4 py-3 font-mono text-xs dark:border-ink-darkRule">
                <span>
                  Evaluated: <strong>{summary?.totalChecked ?? results.length}</strong>{" "}
                  exams
                </span>
                <span className="font-medium text-signal dark:text-emerald-400">
                  {summary?.eligibleCount ??
                    results.filter((r) => r.eligible).length}{" "}
                  / {results.length} eligible
                </span>
              </div>
              <div className="divide-y divide-ink-rule/70 dark:divide-ink-darkRule/70">
                {results.map((item) => {
                  const totalRelax =
                    item.categoryRelaxationYears +
                    item.additionalRelaxationYears;
                  return (
                    <div
                      key={item.examSlug}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/exams/${encodeURIComponent(item.examSlug)}`}
                          className="font-medium hover:underline underline-offset-4"
                        >
                          {item.examName}
                        </Link>
                        <div className="mt-0.5 font-mono text-[10px] text-ink-faint tabular-nums">
                          Age {item.ageAtCutoff.years}y {item.ageAtCutoff.months}m
                          {" · "}Limit {item.minAge}–{item.effectiveMaxAge}
                          {totalRelax > 0 ? ` (+${totalRelax})` : ""} ·{" "}
                          {item.educationLabel}
                        </div>
                        {item.reasons.length > 0 && (
                          <div className="mt-0.5 text-[11px] text-ink-muted">
                            {item.reasons.join("; ")}
                          </div>
                        )}
                        {item.cadreNote && (
                          <div className="mt-0.5 font-mono text-[10px] text-signal dark:text-emerald-400">
                            {item.cadreNote}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          className={`font-mono text-[11px] ${
                            item.eligible
                              ? "font-medium text-signal dark:text-emerald-400"
                              : "text-ink-faint"
                          }`}
                        >
                          {item.eligible ? "ELIGIBLE" : "NOT ELIGIBLE"}
                        </span>
                        <Link
                          href={`/pyq?exam=${encodeURIComponent(item.examSlug)}`}
                          className="font-mono text-[11px] text-ink-muted underline underline-offset-4 hover:text-ink dark:hover:text-[#F2F1EC]"
                        >
                          PYQs →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
