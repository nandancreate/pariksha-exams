"use client";

import type { SearchCatalogResult } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface FlatResult {
  type: "exam" | "paper" | "question";
  href: string;
  title: string;
  subtitle: string;
  badge: string;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<FlatResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setResults([]);
          return;
        }
        const data = (await res.json()) as SearchCatalogResult;

        const flat: FlatResult[] = [];
        for (const exam of data.exams ?? []) {
          flat.push({
            type: "exam",
            href: `/exams/${encodeURIComponent(exam.slug)}`,
            title: exam.name,
            subtitle: `${exam.board} · ${exam.level === "STATE_KA" ? "Karnataka" : "Central"}`,
            badge: "EXAM",
          });
        }
        for (const paper of data.papers ?? []) {
          flat.push({
            type: "paper",
            href: `/pyq/${paper.id}`,
            title: `${paper.examName} — ${paper.stage} (${paper.year})`,
            subtitle: `${paper.board}${paper.shift ? ` · ${paper.shift}` : ""} · ${paper.language.toUpperCase()}`,
            badge: "PAPER",
          });
        }
        for (const q of data.questions ?? []) {
          flat.push({
            type: "question",
            href: `/pyq/${q.paperId}#q-${q.qNumber}`,
            title: q.questionEn,
            subtitle: `${q.subject} · ${q.year} · ${q.stage} · Q${q.qNumber}`,
            badge: "PYQ",
          });
        }
        setResults(flat);
        setActiveIndex(0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  if (!open) return null;

  function handleNavigate(href: string) {
    onClose();
    router.push(href);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : (prev + 1) % results.length
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0
          ? 0
          : (prev - 1 + results.length) % results.length
      );
      return;
    }
    if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      handleNavigate(results[activeIndex].href);
    }
  }

  return (
    <div
      id="cmd-modal"
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 px-4 pt-[14vh] backdrop-blur-[2px] dark:bg-black/60"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div
        className="page-enter w-full max-w-lg overflow-hidden rounded-[4px] border border-ink-rule bg-paper-card shadow-[0_16px_48px_rgba(0,0,0,0.14)] dark:border-ink-darkRule dark:bg-paper-darkCard"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex h-12 items-center gap-3 border-b border-ink-rule px-4 dark:border-ink-darkRule">
          <svg
            className="h-4 w-4 shrink-0 text-ink-faint"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            id="cmd-input"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to exam, PYQ paper, or keyword..."
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink placeholder:text-ink-faint dark:text-[#F2F1EC]"
          />
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-2 py-1.5 font-mono text-[10px] text-ink-faint hover:text-ink dark:hover:text-[#F2F1EC]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto py-1.5 text-[13px]">
          {loading && (
            <div className="px-4 py-6 text-center font-mono text-xs text-ink-faint">
              Searching...
            </div>
          )}

          {!loading && query.trim() === "" && (
            <div className="px-4 py-6 text-center font-mono text-xs text-ink-faint">
              Type to search exams, papers, or bilingual PYQ questions.
            </div>
          )}

          {!loading && query.trim() !== "" && results.length === 0 && (
            <div className="px-4 py-6 text-center font-mono text-xs text-ink-faint">
              No matching exams found for &ldquo;{query.trim()}&rdquo;.
            </div>
          )}

          {!loading &&
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`${item.type}-${idx}-${item.href}`}
                  type="button"
                  onClick={() => handleNavigate(item.href)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "bg-paper dark:bg-paper-darkSubtle"
                      : "bg-transparent"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink dark:text-[#F2F1EC]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                    {item.badge} →
                  </span>
                </button>
              );
            })}
        </div>

        <div className="flex items-center justify-between border-t border-ink-rule bg-paper px-4 py-2 font-mono text-[10px] text-ink-faint dark:border-ink-darkRule dark:bg-paper-dark">
          <span>↑↓ navigate · ↵ open</span>
          <span>PARIKSHA INDEX</span>
        </div>
      </div>
    </div>
  );
}
