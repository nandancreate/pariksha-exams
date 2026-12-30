"use client";

import { scoreMockTest, type MockScoreResult } from "@/lib/scoring";
import type {
  ExamCutoffRow,
  PyqPaperDetail,
  PyqQuestionItem,
} from "@/lib/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { MistakeEntry } from "./PyqExplorerClient";
import { showToast } from "./Toast";

type WorkspaceMode = "reader" | "mock";
type LanguageDisplay = "bilingual" | "en" | "kn";

interface MockSubmitResponse extends MockScoreResult {
  paperId: number;
  attemptId: number | null;
  persisted: boolean;
  timeTakenSeconds: number | null;
}

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PaperWorkspaceClient({
  paperId,
  cutoffsBySlug = {},
}: {
  paperId: string;
  cutoffsBySlug?: Record<string, ExamCutoffRow[]>;
}) {
  const searchParams = useSearchParams();
  const initialMode: WorkspaceMode =
    searchParams.get("mode") === "mock" ? "mock" : "reader";

  const [detail, setDetail] = useState<PyqPaperDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<WorkspaceMode>(initialMode);
  const [langMode, setLangMode] = useState<LanguageDisplay>("bilingual");

  // Reader mode state
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<number, boolean>>({});
  const [reportingId, setReportingId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportSending, setReportSending] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("pariksha_mistakes_v1");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const map: Record<number, boolean> = {};
        for (const item of parsed) {
          if (typeof item?.questionId === "number") {
            map[item.questionId] = true;
          }
        }
        setBookmarkedIds(map);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Mock mode state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [markedIds, setMarkedIds] = useState<Record<number, boolean>>({});
  const [totalSeconds, setTotalSeconds] = useState(600);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [timerPaused, setTimerPaused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [mockResult, setMockResult] = useState<MockSubmitResponse | null>(null);

  useEffect(() => {
    setMode(searchParams.get("mode") === "mock" ? "mock" : "reader");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadPaper() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/pyq/${encodeURIComponent(paperId)}`);
        if (!res.ok) {
          throw new Error(
            res.status === 404 ? "Paper not found." : "Failed to load paper."
          );
        }
        const data = (await res.json()) as PyqPaperDetail;
        if (!active) return;
        setDetail(data);
        const duration = Math.max(10, data.questions.length * 2) * 60;
        setTotalSeconds(duration);
        setSecondsLeft(duration);

        try {
          const draftRaw = window.localStorage.getItem(
            `pariksha_mock_draft_${data.paper.id}`
          );
          if (draftRaw) {
            const draft = JSON.parse(draftRaw);
            if (draft && typeof draft === "object") {
              if (draft.answers && typeof draft.answers === "object") {
                setAnswers(draft.answers);
              }
              if (draft.markedIds && typeof draft.markedIds === "object") {
                setMarkedIds(draft.markedIds);
              }
              if (
                typeof draft.currentIdx === "number" &&
                draft.currentIdx >= 0 &&
                draft.currentIdx < data.questions.length
              ) {
                setCurrentIdx(draft.currentIdx);
              }
              if (
                typeof draft.secondsLeft === "number" &&
                draft.secondsLeft > 0 &&
                draft.secondsLeft <= duration
              ) {
                setSecondsLeft(draft.secondsLeft);
              }
            }
          }
        } catch {
          // Ignore corrupted draft
        }
      } catch (err) {
        if (active) {
          setError((err as Error).message || "Failed to load paper.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadPaper();
    return () => {
      active = false;
    };
  }, [paperId]);

  useEffect(() => {
    if (mode !== "mock" || mockResult || timerPaused || loading || !detail) {
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, mockResult, timerPaused, loading, detail]);

  useEffect(() => {
    if (!detail || mode !== "mock" || mockResult) return;
    const hasProgress =
      Object.keys(answers).length > 0 ||
      Object.values(markedIds).some(Boolean) ||
      currentIdx > 0;
    if (!hasProgress) return;
    try {
      window.localStorage.setItem(
        `pariksha_mock_draft_${detail.paper.id}`,
        JSON.stringify({
          answers,
          markedIds,
          currentIdx,
          secondsLeft,
          updatedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [detail, mode, mockResult, answers, markedIds, currentIdx, secondsLeft]);

  const hasKannada = useMemo(() => {
    if (!detail) return false;
    return detail.questions.some(
      (q) =>
        Boolean(q.questionKn) ||
        q.options.some((opt) => Boolean(opt.text_kn))
    );
  }, [detail]);

  function toggleRevealQuestion(qId: number) {
    setRevealedIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
  }

  function toggleBookmarkMistake(q: PyqQuestionItem) {
    if (!detail) return;
    const isCurrentlySaved = Boolean(bookmarkedIds[q.id]);
    setBookmarkedIds((prev) => ({ ...prev, [q.id]: !isCurrentlySaved }));
    try {
      const raw = window.localStorage.getItem("pariksha_mistakes_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      const list: MistakeEntry[] = Array.isArray(parsed) ? parsed : [];
      let next: MistakeEntry[];
      if (isCurrentlySaved) {
        next = list.filter((item) => item.questionId !== q.id);
        showToast("Removed from Mistake Notebook");
      } else {
        const entry: MistakeEntry = {
          questionId: q.id,
          paperId: detail.paper.id,
          qNumber: q.qNumber,
          examName: detail.paper.examName,
          year: detail.paper.year,
          stage: detail.paper.stage,
          subject: q.subject,
          questionEn: q.questionEn,
          correctOption: q.correctOption,
          source: "bookmark",
          savedAt: new Date().toISOString(),
        };
        next = [entry, ...list.filter((item) => item.questionId !== q.id)];
        showToast("Saved to Mistake Notebook");
      }
      window.localStorage.setItem("pariksha_mistakes_v1", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  async function handleSubmitReport(questionId: number) {
    const trimmed = reportReason.trim();
    if (trimmed.length < 3) {
      showToast("Please enter at least 3 characters");
      return;
    }
    setReportSending(true);
    try {
      const res = await fetch("/api/questions/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, reason: trimmed }),
      });
      if (!res.ok) {
        showToast("Failed to submit report");
        return;
      }
      showToast("Issue reported for review");
      setReportingId(null);
      setReportReason("");
    } catch {
      showToast("Network error reporting issue");
    } finally {
      setReportSending(false);
    }
  }

  function selectAnswer(qId: number, optionKey: string) {
    setAnswers((prev) => ({ ...prev, [String(qId)]: optionKey }));
  }

  function clearAnswer(qId: number) {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[String(qId)];
      return next;
    });
  }

  function toggleMark(qId: number) {
    setMarkedIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
  }

  function clearMockDraft(id: number) {
    try {
      window.localStorage.removeItem(`pariksha_mock_draft_${id}`);
    } catch {
      // Ignore storage errors
    }
  }

  function recordLocalMockOutcome(typedResult: MockSubmitResponse) {
    if (!detail) return;
    clearMockDraft(detail.paper.id);
    try {
      const raw = window.localStorage.getItem("pariksha_mock_history_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      const history = Array.isArray(parsed) ? parsed : [];
      history.push({
        paperId: detail.paper.id,
        score: typedResult.score,
        maxScore: typedResult.maxScore,
        accuracy: typedResult.accuracy,
        submittedAt: new Date().toISOString(),
      });
      window.localStorage.setItem(
        "pariksha_mock_history_v1",
        JSON.stringify(history)
      );

      // Auto-save wrong answers to Mistake Notebook
      const wrongResults = typedResult.questionResults.filter(
        (qr) => qr.status === "wrong"
      );
      if (wrongResults.length > 0) {
        const rawM = window.localStorage.getItem("pariksha_mistakes_v1");
        const parsedM = rawM ? JSON.parse(rawM) : [];
        const mList: MistakeEntry[] = Array.isArray(parsedM) ? parsedM : [];
        const qById = new Map(detail.questions.map((q) => [q.id, q]));
        for (const wr of wrongResults) {
          const qObj = qById.get(wr.questionId);
          if (!qObj) continue;
          if (!mList.some((m) => m.questionId === wr.questionId)) {
            mList.unshift({
              questionId: wr.questionId,
              paperId: detail.paper.id,
              qNumber: wr.qNumber,
              examName: detail.paper.examName,
              year: detail.paper.year,
              stage: detail.paper.stage,
              subject: wr.subject,
              questionEn: qObj.questionEn,
              correctOption: wr.correctOption,
              source: "wrong",
              savedAt: new Date().toISOString(),
            });
          }
        }
        window.localStorage.setItem(
          "pariksha_mistakes_v1",
          JSON.stringify(mList)
        );
      }
    } catch {
      // Ignore storage errors
    }
  }

  function resetMockSession() {
    if (!detail) return;
    const duration = Math.max(10, detail.questions.length * 2) * 60;
    clearMockDraft(detail.paper.id);
    setAnswers({});
    setMarkedIds({});
    setCurrentIdx(0);
    setTotalSeconds(duration);
    setSecondsLeft(duration);
    setTimerPaused(false);
    setMockResult(null);
    setSubmitError(null);
  }

  async function handleSubmitMock() {
    if (!detail) return;
    setSubmitting(true);
    setSubmitError(null);
    const timeTakenSeconds = Math.max(0, totalSeconds - secondsLeft);
    try {
      const res = await fetch("/api/mock/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paperId: detail.paper.id,
          answers,
          timeTakenSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data?.error ?? "Failed to submit mock test.");
        return;
      }
      const typedResult = data as MockSubmitResponse;
      setMockResult(typedResult);
      showToast(`Mock scored: ${typedResult.score} / ${typedResult.maxScore}`);
      recordLocalMockOutcome(typedResult);
    } catch {
      const offlineScored = scoreMockTest(detail.questions, answers, {
        negativeMarkingRatio: detail.paper.negativeMarkingRatio,
      });
      const offlineResult: MockSubmitResponse = {
        paperId: detail.paper.id,
        attemptId: null,
        persisted: false,
        timeTakenSeconds,
        ...offlineScored,
      };
      setMockResult(offlineResult);
      recordLocalMockOutcome(offlineResult);
      showToast(
        `Offline mode: scored locally (${offlineResult.score} / ${offlineResult.maxScore})`
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-[3px] border border-ink-rule bg-paper-card p-10 text-center font-mono text-xs text-ink-muted dark:border-ink-darkRule dark:bg-paper-darkCard">
        Loading question paper...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4 rounded-[3px] border border-ink-rule bg-paper-card p-8 text-center dark:border-ink-darkRule dark:bg-paper-darkCard">
        <p className="text-sm">{error ?? "Paper not found."}</p>
        <Link
          href="/pyq"
          className="inline-block rounded-[3px] bg-ink px-4 py-2 text-xs font-medium text-paper dark:bg-[#F2F1EC] dark:text-ink"
        >
          Back to PYQ Archive
        </Link>
      </div>
    );
  }

  const { paper, questions } = detail;
  const activeQuestion: PyqQuestionItem | undefined = questions[currentIdx];

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-rule pb-4 dark:border-ink-darkRule">
        <div className="flex items-center gap-3">
          <Link
            href="/pyq"
            className="font-mono text-xs text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
          >
            ← EXIT
          </Link>
          <span className="text-ink-rule dark:text-ink-darkRule">|</span>
          <div>
            <h1 className="text-sm font-semibold sm:text-base">
              {paper.examName} — {paper.stage}
              {paper.shift ? ` (${paper.shift})` : ""}
            </h1>
            <p className="font-mono text-[11px] tabular-nums text-ink-muted">
              {paper.year} · {questions.length} Qs · -
              {Number(paper.negativeMarkingRatio).toFixed(2)} negative marking
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasKannada && (
            <div className="inline-flex overflow-hidden rounded-[3px] border border-ink-rule text-xs dark:border-ink-darkRule">
              {(
                [
                  { value: "bilingual", label: "EN + KN" },
                  { value: "en", label: "EN" },
                  { value: "kn", label: "ಕನ್ನಡ" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLangMode(opt.value)}
                  className={`px-2.5 py-1 font-medium transition-colors ${
                    opt.value === "kn" ? "font-kn" : ""
                  } ${
                    langMode === opt.value
                      ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                      : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex overflow-hidden rounded-[3px] border border-ink-rule text-xs dark:border-ink-darkRule">
            <button
              type="button"
              onClick={() => setMode("reader")}
              className={`px-3 py-1.5 font-medium transition-colors ${
                mode === "reader"
                  ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                  : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
              }`}
            >
              Reader Mode
            </button>
            <button
              type="button"
              onClick={() => setMode("mock")}
              className={`px-3 py-1.5 font-medium transition-colors ${
                mode === "mock"
                  ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                  : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
              }`}
            >
              Mock Mode
            </button>
          </div>
        </div>
      </div>

      {mode === "reader" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-ink-rule bg-paper-card px-4 py-3 dark:border-ink-darkRule dark:bg-paper-darkCard">
            <span className="font-mono text-xs text-ink-muted">
              Official Answer Key &amp; Explanations
            </span>
            <button
              type="button"
              onClick={() => setShowAllAnswers((prev) => !prev)}
              className={`rounded-[3px] border px-3 py-1 font-mono text-xs font-medium transition-colors ${
                showAllAnswers
                  ? "border-ink bg-ink text-paper dark:border-[#F2F1EC] dark:bg-[#F2F1EC] dark:text-ink"
                  : "border-ink-rule bg-paper text-ink hover:border-ink dark:border-ink-darkRule dark:bg-paper-dark dark:text-[#F2F1EC]"
              }`}
            >
              {showAllAnswers ? "Hide All Answers" : "Reveal All Answers"}
            </button>
          </div>

          {questions.map((q) => {
            const isRevealed = showAllAnswers || Boolean(revealedIds[q.id]);
            const showEn =
              langMode === "bilingual" || langMode === "en" || !q.questionKn;
            const showKn =
              (langMode === "bilingual" || langMode === "kn") &&
              Boolean(q.questionKn);

            return (
              <article
                key={q.id}
                id={`q-${q.qNumber}`}
                className="rounded-[3px] border border-ink-rule bg-paper-card p-4 sm:p-5 dark:border-ink-darkRule dark:bg-paper-darkCard"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-rule pb-3 dark:border-ink-darkRule">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      Q{String(q.qNumber).padStart(2, "0")}
                    </span>
                    <span className="rounded-[2px] border border-ink-rule px-2 py-0.5 font-mono text-[11px] text-ink-muted dark:border-ink-darkRule">
                      {q.subject}
                    </span>
                    {q.verified && (
                      <span className="font-mono text-[11px] text-signal dark:text-emerald-400">
                        Verified Key
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => toggleBookmarkMistake(q)}
                      aria-pressed={Boolean(bookmarkedIds[q.id])}
                      className={`py-1 ${
                        bookmarkedIds[q.id]
                          ? "font-semibold text-signal dark:text-emerald-400"
                          : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                      }`}
                    >
                      {bookmarkedIds[q.id] ? "★ Saved" : "☆ Bookmark"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportingId(reportingId === q.id ? null : q.id);
                        setReportReason("");
                      }}
                      className="py-1 text-ink-faint hover:text-signal-rust"
                    >
                      Report Issue
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRevealQuestion(q.id)}
                      className="py-1 text-ink-muted underline underline-offset-4 hover:text-ink dark:hover:text-[#F2F1EC]"
                    >
                      {isRevealed ? "Hide Key" : "Show Key"}
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {showEn && (
                    <p className="text-sm leading-relaxed">{q.questionEn}</p>
                  )}
                  {showKn && q.questionKn && (
                    <p className="font-kn text-sm leading-relaxed">
                      {q.questionKn}
                    </p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const isCorrect = isRevealed && opt.key === q.correctOption;
                    return (
                      <div
                        key={opt.key}
                        className={`rounded-[3px] border px-3.5 py-2.5 text-sm ${
                          isCorrect
                            ? "border-signal bg-signal/5 font-medium dark:border-emerald-400"
                            : "border-ink-rule bg-paper/40 dark:border-ink-darkRule dark:bg-paper-dark/40"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`font-mono text-xs font-semibold ${
                              isCorrect
                                ? "text-signal dark:text-emerald-400"
                                : "text-ink-muted"
                            }`}
                          >
                            ({opt.key})
                          </span>
                          <div className="space-y-0.5">
                            {showEn && <div>{opt.text_en}</div>}
                            {showKn && opt.text_kn && (
                              <div className="font-kn text-xs text-ink-muted">
                                {opt.text_kn}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isRevealed && (
                  <div className="mt-4 border-l-2 border-signal bg-paper p-3.5 text-xs dark:border-emerald-400 dark:bg-paper-darkSubtle">
                    <span className="font-mono font-semibold text-signal dark:text-emerald-400">
                      Official Answer: {q.correctOption}
                    </span>
                    {q.explanation && (
                      <p className="mt-1 leading-relaxed text-ink-muted">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                )}

                {reportingId === q.id && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[3px] border border-ink-rule bg-paper p-3 dark:border-ink-darkRule dark:bg-paper-dark">
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Describe typo, wrong key, or translation issue..."
                      className="w-full min-w-0 flex-1 rounded-[3px] border border-ink-rule bg-paper-card px-2.5 py-1.5 text-xs sm:w-auto sm:min-w-[200px] dark:border-ink-darkRule dark:bg-paper-darkCard"
                    />
                    <button
                      type="button"
                      disabled={reportSending}
                      onClick={() => handleSubmitReport(q.id)}
                      className="h-7 rounded-[3px] bg-ink px-3 font-mono text-[11px] text-paper disabled:opacity-50 dark:bg-[#F2F1EC] dark:text-ink"
                    >
                      {reportSending ? "Sending..." : "Submit Report"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {mode === "mock" && !mockResult && activeQuestion && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex min-h-[340px] flex-col justify-between rounded-[3px] border border-ink-rule bg-paper-card p-4 sm:p-6 lg:col-span-8 dark:border-ink-darkRule dark:bg-paper-darkCard">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-muted">
                <span>
                  Q {String(currentIdx + 1).padStart(2, "0")} /{" "}
                  {String(questions.length).padStart(2, "0")}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span>{activeQuestion.subject}</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      secondsLeft <= 60 ? "text-signal-rust" : ""
                    }`}
                  >
                    {formatTimer(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerPaused((p) => !p)}
                    className="py-1 underline underline-offset-2 hover:text-ink dark:hover:text-[#F2F1EC]"
                  >
                    {timerPaused ? "Resume" : "Pause"}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {(langMode === "bilingual" ||
                  langMode === "en" ||
                  !activeQuestion.questionKn) && (
                  <p className="text-base font-medium leading-relaxed">
                    {activeQuestion.questionEn}
                  </p>
                )}
                {(langMode === "bilingual" || langMode === "kn") &&
                  activeQuestion.questionKn && (
                    <p className="font-kn text-sm font-medium leading-relaxed">
                      {activeQuestion.questionKn}
                    </p>
                  )}
              </div>

              <div className="space-y-2">
                {activeQuestion.options.map((opt) => {
                  const selected =
                    answers[String(activeQuestion.id)] === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => selectAnswer(activeQuestion.id, opt.key)}
                      className={`flex w-full items-start gap-3 rounded-[3px] border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        selected
                          ? "border-ink bg-paper dark:border-[#F2F1EC] dark:bg-paper-darkSubtle"
                          : "border-ink-rule hover:border-ink/50 dark:border-ink-darkRule dark:hover:border-white/40"
                      }`}
                    >
                      <span className="font-mono text-xs text-ink-muted">
                        {opt.key}.
                      </span>
                      <div className="space-y-0.5">
                        {(langMode === "bilingual" ||
                          langMode === "en" ||
                          !opt.text_kn) && <div>{opt.text_en}</div>}
                        {(langMode === "bilingual" || langMode === "kn") &&
                          opt.text_kn && (
                            <div className="font-kn text-xs text-ink-muted">
                              {opt.text_kn}
                            </div>
                          )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink-rule pt-5 dark:border-ink-darkRule">
              <div className="flex items-center gap-3 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => clearAnswer(activeQuestion.id)}
                  className="py-1.5 text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => toggleMark(activeQuestion.id)}
                  className={`py-1.5 ${
                    markedIds[activeQuestion.id]
                      ? "font-semibold text-signal-rust"
                      : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                  }`}
                >
                  {markedIds[activeQuestion.id] ? "Marked" : "Mark"}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="py-1.5 font-mono text-xs text-ink-muted hover:text-ink disabled:opacity-30 dark:hover:text-[#F2F1EC]"
                >
                  ← PREV
                </button>
                <button
                  type="button"
                  disabled={currentIdx === questions.length - 1}
                  onClick={() =>
                    setCurrentIdx((i) =>
                      Math.min(questions.length - 1, i + 1)
                    )
                  }
                  className="h-8 rounded-[3px] bg-ink px-3.5 font-mono text-xs text-paper disabled:opacity-30 dark:bg-[#F2F1EC] dark:text-ink"
                >
                  NEXT →
                </button>
              </div>
            </div>
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="space-y-3 rounded-[3px] border border-ink-rule bg-paper-card p-4 dark:border-ink-darkRule dark:bg-paper-darkCard">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Question Palette
              </p>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = Boolean(answers[String(q.id)]);
                  const isMarked = Boolean(markedIds[q.id]);

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-[3px] border font-mono text-xs tabular-nums transition-colors sm:h-8 ${
                        isCurrent
                          ? "border-ink font-semibold dark:border-[#F2F1EC]"
                          : "border-ink-rule dark:border-ink-darkRule"
                      } ${
                        isMarked
                          ? "bg-signal-rust text-white"
                          : isAnswered
                            ? "bg-ink text-paper dark:bg-[#F2F1EC] dark:text-ink"
                            : ""
                      }`}
                    >
                      {String(q.qNumber).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1 border-t border-ink-rule pt-3 font-mono text-[11px] text-ink-muted dark:border-ink-darkRule">
                <div className="flex justify-between">
                  <span>Answered</span>
                  <span className="tabular-nums text-ink dark:text-[#F2F1EC]">
                    {Object.keys(answers).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Unanswered</span>
                  <span className="tabular-nums text-ink dark:text-[#F2F1EC]">
                    {questions.length - Object.keys(answers).length}
                  </span>
                </div>
              </div>

              {submitError && (
                <p className="font-mono text-xs text-signal-rust">
                  {submitError}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitMock}
                className="magnetic-btn h-9 w-full rounded-[3px] bg-ink text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50 dark:bg-[#F2F1EC] dark:text-ink"
              >
                {submitting ? "Scoring..." : "Submit Mock Test"}
              </button>
            </div>
          </aside>
        </div>
      )}

      {mode === "mock" && mockResult && (
        <div className="space-y-6">
          <section className="rounded-[3px] border border-ink bg-paper-card p-6 dark:border-[#F2F1EC] dark:bg-paper-darkCard">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-rule pb-4 dark:border-ink-darkRule">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Final Score
                </p>
                <h2 className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {mockResult.score} / {mockResult.maxScore}{" "}
                  <span className="text-sm font-normal text-ink-muted">
                    ({mockResult.percentage}%)
                  </span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetMockSession}
                  className="h-8 rounded-[3px] border border-ink-rule px-3.5 text-xs font-medium hover:border-ink dark:border-ink-darkRule dark:hover:border-[#F2F1EC]"
                >
                  Retake Mock
                </button>
                <button
                  type="button"
                  onClick={() => setMode("reader")}
                  className="h-8 rounded-[3px] bg-ink px-3.5 text-xs font-medium text-paper dark:bg-[#F2F1EC] dark:text-ink"
                >
                  Open Reader Mode
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div className="rounded-[3px] border border-ink-rule bg-paper p-3 dark:border-ink-darkRule dark:bg-paper-dark">
                <div className="font-mono text-[11px] text-ink-muted">
                  Correct
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-signal dark:text-emerald-400">
                  {mockResult.correctCount}
                </div>
              </div>
              <div className="rounded-[3px] border border-ink-rule bg-paper p-3 dark:border-ink-darkRule dark:bg-paper-dark">
                <div className="font-mono text-[11px] text-ink-muted">
                  Wrong
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-signal-rust">
                  {mockResult.wrongCount}
                </div>
              </div>
              <div className="rounded-[3px] border border-ink-rule bg-paper p-3 dark:border-ink-darkRule dark:bg-paper-dark">
                <div className="font-mono text-[11px] text-ink-muted">
                  Unanswered
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink-muted">
                  {mockResult.unansweredCount}
                </div>
              </div>
              <div className="rounded-[3px] border border-ink-rule bg-paper p-3 dark:border-ink-darkRule dark:bg-paper-dark">
                <div className="font-mono text-[11px] text-ink-muted">
                  Penalty
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  -{mockResult.negativeMarks}
                </div>
              </div>
              <div className="rounded-[3px] border border-ink-rule bg-paper p-3 dark:border-ink-darkRule dark:bg-paper-dark">
                <div className="font-mono text-[11px] text-ink-muted">
                  Accuracy
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {mockResult.accuracy}%
                </div>
              </div>
            </div>

            {(() => {
              const refCutoffs = cutoffsBySlug[paper.examSlug] ?? [];
              if (refCutoffs.length === 0) return null;
              const latestYear = Math.max(...refCutoffs.map((c) => c.year));
              const latestRows = refCutoffs
                .filter((c) => c.year === latestYear)
                .slice(0, 4);
              return (
                <div className="mt-4 border-t border-ink-rule pt-4 dark:border-ink-darkRule">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      Cutoff Comparison ({latestYear} {latestRows[0]?.stage})
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                      Your Score: {mockResult.percentage}% ({mockResult.score}/
                      {mockResult.maxScore})
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {latestRows.map((c) => {
                      const pct = Math.round(
                        (c.cutoffMarks / Math.max(1, c.maxMarks)) * 1000
                      ) / 10;
                      const cleared = mockResult.percentage >= pct;
                      return (
                        <span
                          key={`${c.category}-${c.stage}`}
                          className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] tabular-nums ${
                            cleared
                              ? "border-signal text-signal dark:border-emerald-400 dark:text-emerald-400"
                              : "border-ink-rule text-ink-muted dark:border-ink-darkRule"
                          }`}
                        >
                          {c.category}: {c.cutoffMarks}/{c.maxMarks} ({pct}%)
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </section>

          <section className="overflow-x-auto border-b border-t border-ink-rule bg-paper-card dark:border-ink-darkRule dark:bg-paper-darkCard">
            <div className="border-b border-ink-rule px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted dark:border-ink-darkRule">
              Subject-Wise Breakdown
            </div>
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink-rule font-mono text-[10px] uppercase tracking-wider text-ink-faint dark:border-ink-darkRule">
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Correct</th>
                  <th className="px-4 py-3">Wrong</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-rule/70 dark:divide-ink-darkRule/70">
                {mockResult.subjectBreakdown.map((sub) => (
                  <tr key={sub.subject}>
                    <td className="px-4 py-3 font-medium">{sub.subject}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {sub.total}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-signal dark:text-emerald-400">
                      {sub.correct}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-signal-rust">
                      {sub.wrong}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {sub.score} / {sub.maxScore}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {sub.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Question Review
            </h3>
            {mockResult.questionResults.map((qr) => (
              <div
                key={qr.questionId}
                className="rounded-[3px] border border-ink-rule bg-paper-card p-4 text-sm dark:border-ink-darkRule dark:bg-paper-darkCard"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-semibold">
                      Q{String(qr.qNumber).padStart(2, "0")}
                    </span>
                    <span className="text-ink-muted">{qr.subject}</span>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      qr.status === "correct"
                        ? "text-signal dark:text-emerald-400"
                        : qr.status === "wrong"
                          ? "text-signal-rust"
                          : "text-ink-muted"
                    }`}
                  >
                    {qr.status.toUpperCase()} ({qr.marksAwarded >= 0 ? "+" : ""}
                    {qr.marksAwarded})
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs text-ink-muted">
                  Your Answer: {qr.selectedOption ?? "—"} · Official Key:{" "}
                  <span className="font-semibold text-ink dark:text-[#F2F1EC]">
                    {qr.correctOption}
                  </span>
                </div>
                {qr.explanation && (
                  <p className="mt-2 text-xs text-ink-muted">
                    {qr.explanation}
                  </p>
                )}
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
