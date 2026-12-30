"use client";

import type {
  PyqPaperSummary,
  PyqSubjectsResponse,
  SubjectGroup,
} from "@/lib/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { showToast } from "./Toast";

export interface MistakeEntry {
  questionId: number;
  paperId: number;
  qNumber: number;
  examName: string;
  year: number;
  stage: string;
  subject: string;
  questionEn: string;
  correctOption: string;
  source: "bookmark" | "wrong";
  savedAt: string;
}

type PyqViewTab = "year" | "subject" | "mistakes";

interface GroupedPaperTree {
  examSlug: string;
  examName: string;
  board: string;
  level: string;
  negativeMarkingRatio: number;
  stages: {
    stage: string;
    years: {
      year: number;
      papers: PyqPaperSummary[];
    }[];
  }[];
}

export function PyqExplorerClient() {
  const searchParams = useSearchParams();
  const initialExam = searchParams.get("exam") ?? "ALL";

  const [activeTab, setActiveTab] = useState<PyqViewTab>("year");
  const [papers, setPapers] = useState<PyqPaperSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [examFilter, setExamFilter] = useState<string>(initialExam);
  const [levelFilter, setLevelFilter] = useState<
    "ALL" | "STATE_KA" | "CENTRAL"
  >("ALL");
  const [languageFilter, setLanguageFilter] = useState<string>("ALL");
  const [bestByPaperId, setBestByPaperId] = useState<
    Record<number, { score: number; maxScore: number }>
  >({});

  // Subject drill state
  const [subjectGroups, setSubjectGroups] = useState<SubjectGroup[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>("ALL");

  // Mistake notebook state
  const [mistakes, setMistakes] = useState<MistakeEntry[]>([]);

  useEffect(() => {
    try {
      const rawHistory = window.localStorage.getItem(
        "pariksha_mock_history_v1"
      );
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) {
          const best: Record<number, { score: number; maxScore: number }> = {};
          for (const item of parsed) {
            if (
              typeof item?.paperId === "number" &&
              typeof item?.score === "number" &&
              typeof item?.maxScore === "number"
            ) {
              const prev = best[item.paperId];
              if (!prev || item.score > prev.score) {
                best[item.paperId] = {
                  score: item.score,
                  maxScore: item.maxScore,
                };
              }
            }
          }
          setBestByPaperId(best);
        }
      }

      const rawMistakes = window.localStorage.getItem("pariksha_mistakes_v1");
      if (rawMistakes) {
        const parsedM = JSON.parse(rawMistakes);
        if (Array.isArray(parsedM)) {
          setMistakes(parsedM);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  useEffect(() => {
    setExamFilter(searchParams.get("exam") ?? "ALL");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadPapers() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/pyq");
        if (!res.ok) {
          throw new Error("Failed to load PYQ catalog.");
        }
        const data = (await res.json()) as { papers: PyqPaperSummary[] };
        if (active) {
          setPapers(data.papers ?? []);
        }
      } catch (err) {
        if (active) {
          setError((err as Error).message || "Failed to load PYQ papers.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadPapers();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== "subject" || subjectGroups.length > 0) return;
    let active = true;
    async function loadSubjects() {
      setSubjectsLoading(true);
      try {
        const res = await fetch("/api/pyq/subjects");
        if (!res.ok) return;
        const data = (await res.json()) as PyqSubjectsResponse;
        if (active) {
          setSubjectGroups(data.subjects ?? []);
        }
      } catch {
        // Ignore
      } finally {
        if (active) {
          setSubjectsLoading(false);
        }
      }
    }
    loadSubjects();
    return () => {
      active = false;
    };
  }, [activeTab, subjectGroups.length]);

  function removeMistake(questionId: number) {
    setMistakes((prev) => {
      const next = prev.filter((m) => m.questionId !== questionId);
      try {
        window.localStorage.setItem(
          "pariksha_mistakes_v1",
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    showToast("Removed from Mistake Notebook");
  }

  const examOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of papers) {
      map.set(p.examSlug, p.examName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [papers]);

  const filtered = useMemo(() => {
    return papers.filter((p) => {
      if (examFilter !== "ALL" && p.examSlug !== examFilter) return false;
      if (levelFilter !== "ALL" && p.level !== levelFilter) return false;
      if (languageFilter !== "ALL" && p.language !== languageFilter)
        return false;
      return true;
    });
  }, [papers, examFilter, levelFilter, languageFilter]);

  const groupedTree = useMemo<GroupedPaperTree[]>(() => {
    const examMap = new Map<
      string,
      {
        meta: PyqPaperSummary;
        stageMap: Map<string, Map<number, PyqPaperSummary[]>>;
      }
    >();

    for (const paper of filtered) {
      let examEntry = examMap.get(paper.examSlug);
      if (!examEntry) {
        examEntry = {
          meta: paper,
          stageMap: new Map(),
        };
        examMap.set(paper.examSlug, examEntry);
      }

      let yearMap = examEntry.stageMap.get(paper.stage);
      if (!yearMap) {
        yearMap = new Map();
        examEntry.stageMap.set(paper.stage, yearMap);
      }

      const list = yearMap.get(paper.year) ?? [];
      list.push(paper);
      yearMap.set(paper.year, list);
    }

    return Array.from(examMap.entries()).map(([examSlug, entry]) => ({
      examSlug,
      examName: entry.meta.examName,
      board: entry.meta.board,
      level: entry.meta.level,
      negativeMarkingRatio: entry.meta.negativeMarkingRatio,
      stages: Array.from(entry.stageMap.entries()).map(([stage, yearMap]) => ({
        stage,
        years: Array.from(yearMap.entries())
          .sort((a, b) => b[0] - a[0])
          .map(([year, list]) => ({
            year,
            papers: list,
          })),
      })),
    }));
  }, [filtered]);

  const visibleSubjectGroups = useMemo(() => {
    if (selectedSubject === "ALL") return subjectGroups;
    return subjectGroups.filter((g) => g.subject === selectedSubject);
  }, [subjectGroups, selectedSubject]);

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-ink-rule pb-5 sm:flex-row sm:items-baseline dark:border-ink-darkRule">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">
            Year-Wise PYQ Archive
          </h1>
          <span className="font-mono text-xs tabular-nums text-ink-muted">
            {filtered.length} verified papers · EN &amp; ಕನ್ನಡ
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("year")}
            className={
              activeTab === "year"
                ? "font-semibold text-ink underline decoration-2 underline-offset-4 dark:text-[#F2F1EC]"
                : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
            }
          >
            By Year
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("subject")}
            className={
              activeTab === "subject"
                ? "font-semibold text-ink underline decoration-2 underline-offset-4 dark:text-[#F2F1EC]"
                : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
            }
          >
            By Subject
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("mistakes")}
            className={
              activeTab === "mistakes"
                ? "font-semibold text-ink underline decoration-2 underline-offset-4 dark:text-[#F2F1EC]"
                : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
            }
          >
            Mistake Notebook{" "}
            <span className="font-mono tabular-nums text-signal-rust">
              ({mistakes.length})
            </span>
          </button>
        </div>
      </div>

      {activeTab === "year" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-3.5 text-xs">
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
                  onClick={() => setLevelFilter(tab.value)}
                  className={
                    levelFilter === tab.value
                      ? "font-semibold text-ink underline decoration-2 underline-offset-4 dark:text-[#F2F1EC]"
                      : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by exam"
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="archival-select h-8 max-w-full rounded-[3px] border border-ink-rule bg-paper-card pl-2.5 text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
              >
                <option value="ALL">Exam: All</option>
                {examOptions.map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by language"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                className="archival-select h-8 rounded-[3px] border border-ink-rule bg-paper-card pl-2.5 text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
              >
                <option value="ALL">Language: All</option>
                <option value="bilingual">EN + KN</option>
                <option value="en">EN Only</option>
                <option value="kn">KN Only</option>
              </select>
            </div>
          </div>

          {loading && (
            <div className="py-12 text-center font-mono text-xs text-ink-muted">
              Loading PYQ catalog...
            </div>
          )}

          {error && (
            <div className="rounded-[3px] border border-signal-rust bg-paper-card p-4 font-mono text-xs text-signal-rust dark:bg-paper-darkCard">
              {error}
            </div>
          )}

          {!loading && !error && groupedTree.length === 0 && (
            <div className="py-12 text-center font-mono text-xs text-ink-faint">
              No papers found for selected filters.
            </div>
          )}

          {!loading && !error && groupedTree.length > 0 && (
            <div className="divide-y divide-ink-rule border-b border-ink-rule dark:divide-ink-darkRule dark:border-ink-darkRule">
              {groupedTree.map((examGroup) => (
                <section key={examGroup.examSlug} className="space-y-4 py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <Link
                        href={`/exams/${encodeURIComponent(examGroup.examSlug)}`}
                        className="text-[15px] font-semibold underline-offset-4 hover:underline"
                      >
                        {examGroup.examName}
                      </Link>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {examGroup.board} ·{" "}
                        {examGroup.level === "STATE_KA"
                          ? "Karnataka"
                          : "Central"}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-ink-faint">
                      Neg. Marking: -
                      {Number(examGroup.negativeMarkingRatio).toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {examGroup.stages.map((stageGroup) => (
                      <div key={stageGroup.stage} className="space-y-2">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                          Stage: {stageGroup.stage}
                        </div>
                        <div className="divide-y divide-ink-rule/60 rounded-[3px] border border-ink-rule bg-paper-card dark:divide-ink-darkRule/60 dark:border-ink-darkRule dark:bg-paper-darkCard">
                          {stageGroup.years.flatMap((yearGroup) =>
                            yearGroup.papers.map((paper) => (
                              <div
                                key={paper.id}
                                className="group flex flex-col justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper/60 sm:flex-row sm:items-center dark:hover:bg-paper-darkSubtle/50"
                              >
                                <div className="flex flex-wrap items-center gap-3 text-[13px]">
                                  <span className="w-10 font-mono text-xs font-semibold tabular-nums">
                                    {yearGroup.year}
                                  </span>
                                  <span className="font-medium">
                                    {paper.shift ?? "General Paper"}
                                  </span>
                                  <span className="rounded-[2px] border border-ink-rule px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted dark:border-ink-darkRule">
                                    {paper.language === "bilingual"
                                      ? "EN + KN"
                                      : paper.language.toUpperCase()}
                                  </span>
                                  <span className="font-mono text-[11px] tabular-nums text-ink-faint">
                                    {paper.questionCount} Qs
                                  </span>
                                  {bestByPaperId[paper.id] && (
                                    <span className="rounded-[2px] border border-signal px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-signal dark:border-emerald-400 dark:text-emerald-400">
                                      Best: {bestByPaperId[paper.id].score}/
                                      {bestByPaperId[paper.id].maxScore}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
                                  {paper.pdfUrl?.startsWith("/") && (
                                    <a
                                      href={paper.pdfUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                                    >
                                      PDF ↗
                                    </a>
                                  )}
                                  <Link
                                    href={`/pyq/${paper.id}`}
                                    className="text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                                  >
                                    Reader &amp; Key
                                  </Link>
                                  <Link
                                    href={`/pyq/${paper.id}?mode=mock`}
                                    data-cursor="MOCK"
                                    className="font-medium text-ink underline underline-offset-4 dark:text-[#F2F1EC]"
                                  >
                                    Attempt CBT{" "}
                                    <span className="arrow-nudge">→</span>
                                  </Link>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "subject" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubject("ALL")}
              className={`rounded-[3px] border px-2.5 py-1 font-mono text-xs transition-colors ${
                selectedSubject === "ALL"
                  ? "border-ink bg-ink text-paper dark:border-[#F2F1EC] dark:bg-[#F2F1EC] dark:text-ink"
                  : "border-ink-rule bg-paper-card text-ink-muted hover:text-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:text-[#F2F1EC]"
              }`}
            >
              All Subjects
            </button>
            {subjectGroups.map((sg) => (
              <button
                key={sg.subject}
                type="button"
                onClick={() => setSelectedSubject(sg.subject)}
                className={`rounded-[3px] border px-2.5 py-1 font-mono text-xs transition-colors ${
                  selectedSubject === sg.subject
                    ? "border-ink bg-ink text-paper dark:border-[#F2F1EC] dark:bg-[#F2F1EC] dark:text-ink"
                    : "border-ink-rule bg-paper-card text-ink-muted hover:text-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:text-[#F2F1EC]"
                }`}
              >
                {sg.subject} ({sg.count})
              </button>
            ))}
          </div>

          {subjectsLoading ? (
            <div className="py-12 text-center font-mono text-xs text-ink-muted">
              Loading subject index...
            </div>
          ) : (
            <div className="space-y-6">
              {visibleSubjectGroups.map((sg) => (
                <section key={sg.subject} className="space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-sm font-semibold">{sg.subject}</h2>
                    <span className="font-mono text-xs tabular-nums text-ink-faint">
                      {sg.count} questions
                    </span>
                  </div>
                  <div className="divide-y divide-ink-rule/60 rounded-[3px] border border-ink-rule bg-paper-card dark:divide-ink-darkRule/60 dark:border-ink-darkRule dark:bg-paper-darkCard">
                    {sg.questions.map((q) => (
                      <div
                        key={q.id}
                        className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-[13px] leading-snug">
                            {q.questionEn}
                          </p>
                          <p className="font-mono text-[10px] text-ink-faint">
                            {q.examName} · {q.stage} · {q.year} · Q{q.qNumber}
                          </p>
                        </div>
                        <Link
                          href={`/pyq/${q.paperId}#q-${q.qNumber}`}
                          className="shrink-0 font-mono text-[11px] font-medium text-ink underline underline-offset-4 dark:text-[#F2F1EC]"
                        >
                          Inspect →
                        </Link>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "mistakes" && (
        <div className="space-y-4">
          {mistakes.length === 0 ? (
            <div className="rounded-[3px] border border-ink-rule bg-paper-card p-10 text-center font-mono text-xs text-ink-muted dark:border-ink-darkRule dark:bg-paper-darkCard">
              Your Mistake Notebook is empty. Bookmark questions in Reader Mode
              or submit a Mock Test to collect missed items here.
            </div>
          ) : (
            <div className="divide-y divide-ink-rule/60 rounded-[3px] border border-ink-rule bg-paper-card dark:divide-ink-darkRule/60 dark:border-ink-darkRule dark:bg-paper-darkCard">
              {mistakes.map((m) => (
                <div
                  key={m.questionId}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span
                        className={
                          m.source === "wrong"
                            ? "font-semibold text-signal-rust"
                            : "font-semibold text-signal dark:text-emerald-400"
                        }
                      >
                        {m.source === "wrong" ? "MISSED IN MOCK" : "BOOKMARKED"}
                      </span>
                      <span className="text-ink-faint">·</span>
                      <span className="text-ink-muted">
                        {m.examName} ({m.year} · {m.stage}) · {m.subject}
                      </span>
                    </div>
                    <p className="text-[13px] leading-snug">{m.questionEn}</p>
                    <p className="font-mono text-[10px] text-ink-faint">
                      Official Answer: {m.correctOption}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
                    <Link
                      href={`/pyq/${m.paperId}#q-${m.qNumber}`}
                      className="py-1 font-medium text-ink underline underline-offset-4 dark:text-[#F2F1EC]"
                    >
                      Review →
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeMistake(m.questionId)}
                      className="py-1 text-ink-faint hover:text-signal-rust"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
