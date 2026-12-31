"use client";

import type {
  AdminReviewCycle,
  AdminReviewQuestion,
  AdminReviewResponse,
  ExamCycleStatus,
} from "@/lib/types";
import { useCallback, useEffect, useState } from "react";
import { showToast } from "./Toast";

type AdminTab = "questions" | "cycles";

const CYCLE_STATUSES: ExamCycleStatus[] = [
  "Upcoming",
  "Notification Out",
  "Application Open",
  "Admit Card",
  "Exam Date",
  "Answer Key",
  "Result",
  "Closed",
];

interface QuestionDraft {
  questionEn: string;
  questionKn: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
}

interface CycleDraft {
  status: ExamCycleStatus;
  applyEnd: string;
  examDate: string;
}

export function AdminReviewClient() {
  const [activeTab, setActiveTab] = useState<AdminTab>("questions");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [adminSecret, setAdminSecret] = useState("");
  const [showSecretInput, setShowSecretInput] = useState(false);

  const [questions, setQuestions] = useState<AdminReviewQuestion[]>([]);
  const [cycles, setCycles] = useState<AdminReviewCycle[]>([]);
  const [source, setSource] = useState<"database" | "seed">("seed");

  const [qDrafts, setQDrafts] = useState<Record<number, QuestionDraft>>({});
  const [cDrafts, setCDrafts] = useState<Record<number, CycleDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadReviewData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (adminSecret.trim()) {
        headers["x-admin-secret"] = adminSecret.trim();
      }
      const res = await fetch("/api/admin/review", { headers });
      if (res.status === 401) {
        setShowSecretInput(true);
        setError(
          "Admin secret required (401). Enter ADMIN_SECRET below and retry."
        );
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          body?.error ?? `Failed to load admin review queue (${res.status}).`
        );
      }
      const data = (await res.json()) as AdminReviewResponse;
      setQuestions(data.unverifiedQuestions ?? []);
      setCycles(data.cycles ?? []);
      setSource(data.source ?? "seed");

      const nextQDrafts: Record<number, QuestionDraft> = {};
      for (const q of data.unverifiedQuestions ?? []) {
        nextQDrafts[q.id] = {
          questionEn: q.questionEn,
          questionKn: q.questionKn ?? "",
          correctOption: q.correctOption,
          explanation: q.explanation ?? "",
        };
      }
      setQDrafts(nextQDrafts);

      const nextCDrafts: Record<number, CycleDraft> = {};
      for (const c of data.cycles ?? []) {
        nextCDrafts[c.id] = {
          status: c.status,
          applyEnd: c.applyEnd ?? "",
          examDate: c.examDate ?? "",
        };
      }
      setCDrafts(nextCDrafts);
    } catch (err) {
      setError((err as Error).message || "Failed to load review queue.");
    } finally {
      setLoading(false);
    }
  }, [adminSecret]);

  useEffect(() => {
    loadReviewData();
  }, [loadReviewData]);

  async function handleApproveQuestion(qId: number) {
    const draft = qDrafts[qId];
    if (!draft) return;

    setSavingId(`q-${qId}`);
    setError(null);
    setNotice(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (adminSecret.trim()) {
        headers["x-admin-secret"] = adminSecret.trim();
      }

      const res = await fetch("/api/admin/review", {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          type: "question",
          id: qId,
          questionEn: draft.questionEn,
          questionKn: draft.questionKn.trim() || null,
          correctOption: draft.correctOption,
          explanation: draft.explanation.trim() || null,
          verified: true,
        }),
      });

      if (res.status === 401) {
        setShowSecretInput(true);
        setError("Unauthorized (401). Enter ADMIN_SECRET and retry.");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to verify question.");
        return;
      }

      setQuestions((prev) => prev.filter((item) => item.id !== qId));
      setNotice(`Question #${qId} approved and marked verified.`);
      showToast("Verified and published to archive");
    } catch {
      setError("Network error while verifying question.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleSaveCycle(cycleId: number) {
    const draft = cDrafts[cycleId];
    if (!draft) return;

    setSavingId(`c-${cycleId}`);
    setError(null);
    setNotice(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (adminSecret.trim()) {
        headers["x-admin-secret"] = adminSecret.trim();
      }

      const res = await fetch("/api/admin/review", {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          type: "cycle",
          id: cycleId,
          status: draft.status,
          applyEnd: draft.applyEnd.trim() || null,
          examDate: draft.examDate.trim() || null,
        }),
      });

      if (res.status === 401) {
        setShowSecretInput(true);
        setError("Unauthorized (401). Enter ADMIN_SECRET and retry.");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to update exam cycle.");
        return;
      }

      const updated = data.cycle as AdminReviewCycle;
      setCycles((prev) =>
        prev.map((c) => (c.id === cycleId ? { ...c, ...updated } : c))
      );
      setNotice(
        `Updated ${updated.examName} (${updated.year}) to ${updated.status}.`
      );
      showToast(`Saved ${updated.examName} (${updated.year})`);
    } catch {
      setError("Network error while updating exam cycle.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-ink-rule pb-5 sm:flex-row sm:items-baseline dark:border-ink-darkRule">
        <div className="flex flex-wrap items-baseline gap-4">
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">
            OCR Review Queue
          </h1>
          <span className="font-mono text-xs text-ink-muted">
            <span id="queue-count" className="tabular-nums">
              {questions.length}
            </span>{" "}
            pending verification · {source}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            id="admin-tab-queue"
            onClick={() => setActiveTab("questions")}
            className={
              activeTab === "questions"
                ? "font-semibold underline decoration-2 underline-offset-4"
                : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
            }
          >
            PYQ Queue ({questions.length})
          </button>
          <button
            type="button"
            id="admin-tab-cycles"
            onClick={() => setActiveTab("cycles")}
            className={
              activeTab === "cycles"
                ? "font-semibold underline decoration-2 underline-offset-4"
                : "font-medium text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
            }
          >
            Exam Cycles ({cycles.length})
          </button>
          <button
            type="button"
            onClick={() => setShowSecretInput((prev) => !prev)}
            className="rounded-[3px] border border-ink-rule px-2.5 py-1 font-mono text-[11px] text-ink-muted hover:text-ink dark:border-ink-darkRule dark:hover:text-[#F2F1EC]"
          >
            {showSecretInput ? "Hide Secret" : "Admin Secret"}
          </button>
        </div>
      </div>

      {showSecretInput && (
        <section className="flex flex-wrap items-center gap-3 rounded-[3px] border border-ink-rule bg-paper-card p-4 dark:border-ink-darkRule dark:bg-paper-darkCard">
          <label
            htmlFor="admin-secret-input"
            className="font-mono text-xs uppercase tracking-wider text-ink-muted"
          >
            ADMIN_SECRET
          </label>
          <input
            id="admin-secret-input"
            type="password"
            value={adminSecret}
            onChange={(e) => setAdminSecret(e.target.value)}
            placeholder="Enter x-admin-secret header value"
            className="w-full min-w-0 flex-1 rounded-[3px] border border-ink-rule bg-paper px-3 py-1.5 font-mono text-xs focus:border-ink sm:w-auto sm:min-w-[240px] dark:border-ink-darkRule dark:bg-paper-dark dark:focus:border-[#F2F1EC]"
          />
          <button
            type="button"
            onClick={loadReviewData}
            className="h-8 rounded-[3px] bg-ink px-3.5 text-xs font-medium text-paper dark:bg-[#F2F1EC] dark:text-ink"
          >
            Unlock &amp; Reload
          </button>
        </section>
      )}

      {error && (
        <div className="rounded-[3px] border border-signal-rust bg-paper-card px-4 py-3 font-mono text-xs text-signal-rust dark:bg-paper-darkCard">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-[3px] border border-signal bg-paper-card px-4 py-3 font-mono text-xs text-signal dark:border-emerald-400 dark:bg-paper-darkCard dark:text-emerald-400">
          {notice}
        </div>
      )}

      {loading && (
        <div className="py-8 text-center font-mono text-xs text-ink-muted">
          Loading review items...
        </div>
      )}

      {!loading && activeTab === "questions" && (
        <div className="divide-y divide-ink-rule border-b border-ink-rule dark:divide-ink-darkRule dark:border-ink-darkRule">
          {questions.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-signal dark:text-emerald-400">
              All OCR items verified. Queue is empty.
            </div>
          ) : (
            questions.map((q) => {
              const draft = qDrafts[q.id];
              if (!draft) return null;
              const isSaving = savingId === `q-${q.id}`;

              return (
                <article key={q.id} className="space-y-3 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <span className="font-mono font-semibold tabular-nums">
                        #{q.id} · Q{q.qNumber}
                      </span>
                      <span className="font-semibold">{q.examName}</span>
                      <span className="font-mono text-ink-faint">
                        {q.stage} · {q.year}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-signal-rust">
                        Unverified
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleApproveQuestion(q.id)}
                      className="h-8 rounded-[3px] bg-ink px-3 font-mono text-[11px] text-paper hover:opacity-90 disabled:opacity-50 sm:h-7 dark:bg-[#F2F1EC] dark:text-ink"
                    >
                      {isSaving ? "Saving..." : "Approve & Publish"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <textarea
                      rows={2}
                      value={draft.questionEn}
                      onChange={(e) =>
                        setQDrafts((prev) => ({
                          ...prev,
                          [q.id]: { ...draft, questionEn: e.target.value },
                        }))
                      }
                      className="w-full resize-none rounded-[3px] border border-ink-rule bg-paper-card p-2.5 text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
                    />
                    <textarea
                      rows={2}
                      placeholder="Kannada translation (optional)..."
                      value={draft.questionKn}
                      onChange={(e) =>
                        setQDrafts((prev) => ({
                          ...prev,
                          [q.id]: { ...draft, questionKn: e.target.value },
                        }))
                      }
                      className="font-kn w-full resize-none rounded-[3px] border border-ink-rule bg-paper-card p-2.5 text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <select
                      aria-label={`Correct option for question ${q.id}`}
                      value={draft.correctOption}
                      onChange={(e) =>
                        setQDrafts((prev) => ({
                          ...prev,
                          [q.id]: {
                            ...draft,
                            correctOption: e.target.value as
                              | "A"
                              | "B"
                              | "C"
                              | "D",
                          },
                        }))
                      }
                      className="archival-select h-8 rounded-[3px] border border-ink-rule bg-paper-card px-2.5 font-mono text-xs dark:border-ink-darkRule dark:bg-paper-darkCard"
                    >
                      <option value="A">Correct: Option A</option>
                      <option value="B">Correct: Option B</option>
                      <option value="C">Correct: Option C</option>
                      <option value="D">Correct: Option D</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Explanation (optional)..."
                      value={draft.explanation}
                      onChange={(e) =>
                        setQDrafts((prev) => ({
                          ...prev,
                          [q.id]: { ...draft, explanation: e.target.value },
                        }))
                      }
                      className="h-8 rounded-[3px] border border-ink-rule bg-paper-card px-3 text-xs sm:col-span-2 dark:border-ink-darkRule dark:bg-paper-darkCard"
                    />
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {!loading && activeTab === "cycles" && (
        <section className="overflow-x-auto border-b border-t border-ink-rule bg-paper-card dark:border-ink-darkRule dark:bg-paper-darkCard">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink-rule font-mono text-[10px] uppercase tracking-wider text-ink-faint dark:border-ink-darkRule">
                <th className="px-4 py-3">Exam</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Apply End</th>
                <th className="px-4 py-3">Exam Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-rule/70 dark:divide-ink-darkRule/70">
              {cycles.map((cycle) => {
                const draft = cDrafts[cycle.id];
                if (!draft) return null;
                const isSaving = savingId === `c-${cycle.id}`;

                return (
                  <tr
                    key={cycle.id}
                    className="hover:bg-paper/60 dark:hover:bg-paper-darkSubtle/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">{cycle.examName}</div>
                      <div className="font-mono text-[10px] text-ink-faint">
                        {cycle.board} ·{" "}
                        {cycle.level === "STATE_KA" ? "Karnataka" : "Central"}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      {cycle.year}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${cycle.examName}`}
                        value={draft.status}
                        onChange={(e) =>
                          setCDrafts((prev) => ({
                            ...prev,
                            [cycle.id]: {
                              ...draft,
                              status: e.target.value as ExamCycleStatus,
                            },
                          }))
                        }
                        className="archival-select h-8 rounded-[3px] border border-ink-rule bg-transparent px-2 text-xs dark:border-ink-darkRule"
                      >
                        {CYCLE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        aria-label={`Apply end date for ${cycle.examName}`}
                        value={draft.applyEnd}
                        onChange={(e) =>
                          setCDrafts((prev) => ({
                            ...prev,
                            [cycle.id]: { ...draft, applyEnd: e.target.value },
                          }))
                        }
                        className="h-8 rounded-[3px] border border-ink-rule bg-transparent px-2 font-mono text-xs tabular-nums dark:border-ink-darkRule"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        aria-label={`Exam date for ${cycle.examName}`}
                        value={draft.examDate}
                        onChange={(e) =>
                          setCDrafts((prev) => ({
                            ...prev,
                            [cycle.id]: { ...draft, examDate: e.target.value },
                          }))
                        }
                        className="h-8 rounded-[3px] border border-ink-rule bg-transparent px-2 font-mono text-xs tabular-nums dark:border-ink-darkRule"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveCycle(cycle.id)}
                        className="h-8 rounded-[3px] bg-ink px-3 font-mono text-[11px] text-paper hover:opacity-90 disabled:opacity-50 sm:h-7 dark:bg-[#F2F1EC] dark:text-ink"
                      >
                        {isSaving ? "Saving..." : "Save"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
