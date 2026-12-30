"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface SpecimenItem {
  code: string;
  board: string;
  title: string;
  desc: string;
  paperId: number;
  svg: string;
}

const SPECIMENS: SpecimenItem[] = [
  {
    code: "PLATE 01",
    board: "KPSC · 2024",
    title: "KAS Bilingual Question Sheet",
    desc: "Side-by-side English and Kannada OCR extraction aligned to final revised KPSC answer key.",
    paperId: 1,
    svg: `
      <svg viewBox="0 0 320 210" class="w-full h-auto block" xmlns="http://www.w3.org/2000/svg">
        <rect x="0.5" y="0.5" width="319" height="209" rx="2" fill="currentColor" fill-opacity="0.02" stroke="currentColor" stroke-opacity="0.16"/>
        <line x1="160" y1="36" x2="160" y2="194" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="3 3"/>
        <text x="16" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="currentColor" opacity="0.55">KPSC / KAS-2024 / GS-I</text>
        <text x="242" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="#164E3F">FINAL KEY</text>
        <line x1="16" y1="34" x2="304" y2="34" stroke="currentColor" stroke-opacity="0.18"/>
        <text x="16" y="54" font-family="IBM Plex Sans, sans-serif" font-size="9" font-weight="600" fill="currentColor">Q14. Border Districts</text>
        <rect x="16" y="64" width="126" height="5" rx="1" fill="currentColor" opacity="0.16"/>
        <rect x="16" y="75" width="108" height="5" rx="1" fill="currentColor" opacity="0.12"/>
        <circle cx="22" cy="100" r="4" stroke="currentColor" stroke-opacity="0.35" fill="none"/>
        <rect x="32" y="97.5" width="76" height="5" rx="1" fill="currentColor" opacity="0.14"/>
        <circle cx="22" cy="118" r="4" fill="#164E3F"/>
        <rect x="32" y="115.5" width="88" height="5" rx="1" fill="#164E3F" opacity="0.65"/>
        <circle cx="22" cy="136" r="4" stroke="currentColor" stroke-opacity="0.35" fill="none"/>
        <rect x="32" y="133.5" width="68" height="5" rx="1" fill="currentColor" opacity="0.14"/>
        <text x="174" y="54" font-family="Noto Sans Kannada, sans-serif" font-size="9" font-weight="600" fill="currentColor">ಪ್ರ.14 ಕನ್ನಡ ಆವೃತ್ತಿ</text>
        <rect x="174" y="64" width="124" height="5" rx="1" fill="currentColor" opacity="0.16"/>
        <rect x="174" y="75" width="96" height="5" rx="1" fill="currentColor" opacity="0.12"/>
        <rect x="174" y="114" width="112" height="12" rx="1.5" fill="#164E3F" fill-opacity="0.1" stroke="#164E3F" stroke-opacity="0.4"/>
        <text x="180" y="123" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="#164E3F">B · BELAGAVI ✓</text>
        <text x="16" y="186" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="currentColor" opacity="0.45">OCR CONFIDENCE 99.4% · VERIFIED</text>
      </svg>`,
  },
  {
    code: "PLATE 02",
    board: "OMR · KEY",
    title: "Revised OMR Matrix & Grace Marks",
    desc: "Visual audit sheet mapping official tentative keys against final revised keys and grace-marked items.",
    paperId: 2,
    svg: `
      <svg viewBox="0 0 320 210" class="w-full h-auto block" xmlns="http://www.w3.org/2000/svg">
        <rect x="0.5" y="0.5" width="319" height="209" rx="2" fill="currentColor" fill-opacity="0.02" stroke="currentColor" stroke-opacity="0.16"/>
        <text x="16" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="currentColor" opacity="0.55">OMR SHEET // SERIES-B</text>
        <text x="236" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="#B83A1B">2 GRACE Qs</text>
        <line x1="16" y1="34" x2="304" y2="34" stroke="currentColor" stroke-opacity="0.18"/>
        ${[0, 1, 2, 3, 4, 5]
          .map((r) => {
            const y = 56 + r * 22;
            const filled = [1, 2, 0, 3, 1, 2][r];
            const isGrace = r === 3;
            return `
              <text x="18" y="${y + 3}" font-family="IBM Plex Mono, monospace" font-size="8" fill="currentColor" opacity="0.5">0${r + 1}</text>
              ${[0, 1, 2, 3]
                .map((c) => {
                  const cx = 56 + c * 24;
                  const active = c === filled;
                  const col = isGrace ? "#B83A1B" : "#164E3F";
                  return `<circle cx="${cx}" cy="${y}" r="5.5" fill="${active ? col : "none"}" stroke="${active ? col : "currentColor"}" stroke-opacity="${active ? 1 : 0.28}" stroke-width="1.2"/>`;
                })
                .join("")}
              <rect x="164" y="${y - 3}" width="${isGrace ? 110 : 84}" height="6" rx="1" fill="${isGrace ? "#B83A1B" : "currentColor"}" opacity="${isGrace ? 0.22 : 0.1}"/>
            `;
          })
          .join("")}
        <text x="16" y="194" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="currentColor" opacity="0.45">DIFF AUDIT · TENTATIVE → FINAL</text>
      </svg>`,
  },
  {
    code: "PLATE 03",
    board: "UPSC · 5YR",
    title: "Subject Weightage Distribution",
    desc: "Five-year question density across Polity, Economy, Geography, and Environment for Prelims Paper-I.",
    paperId: 3,
    svg: `
      <svg viewBox="0 0 320 210" class="w-full h-auto block" xmlns="http://www.w3.org/2000/svg">
        <rect x="0.5" y="0.5" width="319" height="209" rx="2" fill="currentColor" fill-opacity="0.02" stroke="currentColor" stroke-opacity="0.16"/>
        <text x="16" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="currentColor" opacity="0.55">WEIGHTAGE // 2020–2024</text>
        <line x1="16" y1="34" x2="304" y2="34" stroke="currentColor" stroke-opacity="0.18"/>
        ${[
          { label: "POLITY", w: 175, val: "19%", hi: true },
          { label: "ECONOMY", w: 150, val: "16%", hi: false },
          { label: "ENV & ECO", w: 142, val: "15%", hi: false },
          { label: "GEOGRAPHY", w: 120, val: "13%", hi: false },
          { label: "HISTORY", w: 108, val: "11%", hi: false },
        ]
          .map((b, i) => {
            const y = 56 + i * 26;
            return `
              <text x="16" y="${y + 4}" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="currentColor" opacity="0.65">${b.label}</text>
              <rect x="86" y="${y - 4}" width="${b.w}" height="10" rx="1" fill="${b.hi ? "#164E3F" : "currentColor"}" opacity="${b.hi ? 0.85 : 0.2}"/>
              <text x="${92 + b.w}" y="${y + 4}" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="currentColor" opacity="0.65">${b.val}</text>
            `;
          })
          .join("")}
        <text x="16" y="194" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="currentColor" opacity="0.45">500 QUESTIONS TAGGED BY SYLLABUS</text>
      </svg>`,
  },
  {
    code: "PLATE 04",
    board: "CBT · MODE",
    title: "Timed Negative-Marking Engine",
    desc: "Distraction-free exam simulation with mid-question Kannada toggle, keyboard navigation, and instant score math.",
    paperId: 4,
    svg: `
      <svg viewBox="0 0 320 210" class="w-full h-auto block" xmlns="http://www.w3.org/2000/svg">
        <rect x="0.5" y="0.5" width="319" height="209" rx="2" fill="currentColor" fill-opacity="0.02" stroke="currentColor" stroke-opacity="0.16"/>
        <text x="16" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="currentColor" opacity="0.55">CBT ENGINE // +2.00 / -0.33</text>
        <text x="256" y="24" font-family="IBM Plex Mono, monospace" font-size="8" fill="currentColor">58:42</text>
        <line x1="16" y1="34" x2="304" y2="34" stroke="currentColor" stroke-opacity="0.18"/>
        <rect x="16" y="48" width="186" height="122" rx="2" fill="none" stroke="currentColor" stroke-opacity="0.18"/>
        <rect x="28" y="62" width="140" height="6" rx="1" fill="currentColor" opacity="0.22"/>
        <rect x="28" y="74" width="110" height="6" rx="1" fill="currentColor" opacity="0.14"/>
        <rect x="28" y="96" width="162" height="18" rx="1.5" fill="currentColor" opacity="0.05" stroke="currentColor" stroke-opacity="0.15"/>
        <rect x="28" y="120" width="162" height="18" rx="1.5" fill="#164E3F" fill-opacity="0.12" stroke="#164E3F" stroke-opacity="0.5"/>
        <rect x="214" y="48" width="90" height="122" rx="2" fill="none" stroke="currentColor" stroke-opacity="0.18"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8]
          .map((n) => {
            const col = n % 3;
            const row = Math.floor(n / 3);
            const x = 224 + col * 24;
            const y = 62 + row * 24;
            const done = n < 4;
            return `<rect x="${x}" y="${y}" width="18" height="18" rx="1.5" fill="${done ? "#164E3F" : "none"}" fill-opacity="${done ? 0.85 : 0}" stroke="currentColor" stroke-opacity="${done ? 0 : 0.25}"/>`;
          })
          .join("")}
        <text x="16" y="194" font-family="IBM Plex Mono, monospace" font-size="7.5" fill="currentColor" opacity="0.45">AUTO-SAVE · ZERO LAYOUT SHIFT</text>
      </svg>`,
  },
];

export function SpecimenShowcase() {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalOpen(false);
      } else if (e.key === "ArrowRight") {
        setActiveIdx((prev) => (prev + 1) % SPECIMENS.length);
        setZoomed(false);
      } else if (e.key === "ArrowLeft") {
        setActiveIdx((prev) => (prev - 1 + SPECIMENS.length) % SPECIMENS.length);
        setZoomed(false);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [modalOpen]);

  function openModal(idx: number) {
    setActiveIdx(idx);
    setZoomed(false);
    setModalOpen(true);
  }

  const activeSpec = SPECIMENS[activeIdx];

  return (
    <div className="space-y-5 border-t border-ink-rule pt-8 dark:border-ink-darkRule">
      <div
        data-reveal
        className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"
      >
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            Media Showcase · Digitized Specimens
          </p>
          <h2 className="mt-0.5 text-lg font-semibold tracking-[-0.015em]">
            Verified Question Sheets &amp; Analytics Previews
          </h2>
        </div>
        <span className="font-mono text-[11px] text-ink-muted">
          Click any plate to inspect full specimen
        </span>
      </div>

      <div
        id="specimen-grid"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {SPECIMENS.map((s, idx) => (
          <article
            key={s.code}
            role="button"
            tabIndex={0}
            onClick={() => openModal(idx)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openModal(idx);
              }
            }}
            onMouseMove={(e) => {
              const card = e.currentTarget;
              const rect = card.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              card.style.setProperty("--mx", `${x}px`);
              card.style.setProperty("--my", `${y}px`);
              const rx = (y / rect.height - 0.5) * -4;
              const ry = (x / rect.width - 0.5) * 4;
              card.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "";
            }}
            data-reveal
            data-cursor="INSPECT"
            style={{ "--reveal-delay": `${idx * 70}ms` } as React.CSSProperties}
            className="specimen-card group cursor-pointer space-y-3 rounded-[3px] border border-ink-rule bg-paper-card p-3.5 hover:border-ink/50 dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:border-white/35"
          >
            <div className="flex items-center justify-between font-mono text-[10px] text-ink-faint">
              <span>{s.code}</span>
              <span>{s.board}</span>
            </div>
            <div
              className="overflow-hidden rounded-[2px] bg-paper p-2 transition-transform duration-300 group-hover:scale-[1.015] dark:bg-paper-dark"
              dangerouslySetInnerHTML={{ __html: s.svg }}
            />
            <div className="space-y-1">
              <h3 className="flex items-center justify-between gap-2 text-[13px] font-medium">
                <span className="truncate">{s.title}</span>
                <span className="arrow-nudge font-mono text-xs text-ink-muted">
                  ↗
                </span>
              </h3>
              <p className="line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                {s.desc}
              </p>
            </div>
          </article>
        ))}
      </div>

      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            id="specimen-modal"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label={activeSpec.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px] dark:bg-black/75"
          >
            <div className="page-enter w-full max-w-3xl overflow-hidden rounded-[4px] border border-ink-rule bg-paper-card shadow-[0_24px_64px_rgba(0,0,0,0.22)] dark:border-ink-darkRule dark:bg-paper-darkCard">
              <div className="flex flex-col gap-2.5 border-b border-ink-rule px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-2.5 dark:border-ink-darkRule">
                <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                  <span
                    id="spec-modal-code"
                    className="shrink-0 rounded-[2px] border border-ink-rule px-1.5 py-0.5 font-mono text-[11px] text-ink-muted dark:border-ink-darkRule"
                  >
                    {activeSpec.code} · {activeSpec.board}
                  </span>
                  <h3
                    id="spec-modal-title"
                    className="truncate text-sm font-semibold"
                  >
                    {activeSpec.title}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    id="spec-zoom-btn"
                    onClick={() => setZoomed((z) => !z)}
                    className="h-8 rounded-[2px] border border-ink-rule px-2.5 font-mono text-[10px] text-ink-muted hover:text-ink sm:h-7 dark:border-ink-darkRule dark:hover:text-[#F2F1EC]"
                  >
                    {zoomed ? "128% · RESET" : "100% · ZOOM"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIdx(
                        (prev) =>
                          (prev - 1 + SPECIMENS.length) % SPECIMENS.length
                      );
                      setZoomed(false);
                    }}
                    title="Previous plate"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-ink-rule text-ink-muted hover:text-ink sm:h-7 sm:w-7 dark:border-ink-darkRule dark:hover:text-[#F2F1EC]"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIdx((prev) => (prev + 1) % SPECIMENS.length);
                      setZoomed(false);
                    }}
                    title="Next plate"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-ink-rule text-ink-muted hover:text-ink sm:h-7 sm:w-7 dark:border-ink-darkRule dark:hover:text-[#F2F1EC]"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="h-8 px-2 font-mono text-[10px] text-ink-faint hover:text-ink sm:h-7 dark:hover:text-[#F2F1EC]"
                  >
                    ESC
                  </button>
                </div>
              </div>

              <div
                className={`flex max-h-[68vh] overflow-auto bg-paper p-4 sm:p-6 dark:bg-paper-dark ${
                  zoomed
                    ? "items-start justify-start"
                    : "items-center justify-center"
                }`}
              >
                <div
                  id="spec-modal-canvas"
                  className={`transition-all duration-300 ${
                    zoomed ? "w-[128%] max-w-none shrink-0" : "w-full max-w-xl"
                  }`}
                  dangerouslySetInnerHTML={{ __html: activeSpec.svg }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-rule px-5 py-3 text-xs dark:border-ink-darkRule">
                <p id="spec-modal-desc" className="text-ink-muted">
                  {activeSpec.desc}
                </p>
                <Link
                  href={`/pyq/${activeSpec.paperId}?mode=mock`}
                  onClick={() => setModalOpen(false)}
                  className="font-mono text-[11px] font-medium text-ink underline underline-offset-4 dark:text-[#F2F1EC]"
                >
                  Open in CBT Engine →
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
