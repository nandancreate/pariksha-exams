"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CommandPalette } from "./CommandPalette";
import { showToast } from "./Toast";

const NAV_ITEMS = [
  { href: "/", label: "Tracker" },
  { href: "/pyq", label: "PYQ Archive" },
  { href: "/eligibility", label: "Eligibility" },
  { href: "/admin", label: "Review Queue", isAdmin: true },
];

export function TopNav() {
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [unverifiedCount, setUnverifiedCount] = useState<number>(3);

  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/review")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && typeof data?.stats?.unverifiedCount === "number") {
          setUnverifiedCount(data.stats.unverifiedCount);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const updateIndicator = useCallback(() => {
    const indicator = indicatorRef.current;
    if (!indicator) return;

    const activeItem = NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    );
    const activeEl = activeItem ? linkRefs.current[activeItem.href] : null;

    if (!activeEl) {
      indicator.style.opacity = "0";
      return;
    }

    indicator.style.opacity = "1";
    indicator.style.width = `${activeEl.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeEl.offsetLeft}px)`;
  }, [pathname]);

  useEffect(() => {
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [updateIndicator]);

  function toggleTheme() {
    const root = document.documentElement;
    const willBeDark = !root.classList.contains("dark");
    root.classList.toggle("dark", willBeDark);
    root.classList.toggle("light", !willBeDark);
    try {
      window.localStorage.setItem(
        "pariksha_theme",
        willBeDark ? "dark" : "light"
      );
    } catch {
      // Ignore storage errors
    }
    showToast(willBeDark ? "Dark surface active" : "Paper surface active");
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink-rule bg-paper/90 backdrop-blur-md dark:border-ink-darkRule dark:bg-paper-dark/90">
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              data-cursor="HOME"
              aria-label="PARIKSHA"
              className="group inline-flex items-center gap-2.5 py-3"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="text-ink transition-transform duration-300 group-hover:rotate-[-6deg] dark:text-[#F2F1EC]"
              >
                <rect
                  x="3"
                  y="3"
                  width="26"
                  height="26"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="2.6"
                />
                <line
                  x1="9"
                  y1="11"
                  x2="23"
                  y2="11"
                  stroke="currentColor"
                  strokeWidth="2.6"
                />
                <line
                  x1="9"
                  y1="16.5"
                  x2="17"
                  y2="16.5"
                  stroke="currentColor"
                  strokeWidth="2.6"
                />
                <circle cx="11.5" cy="22" r="2.6" fill="currentColor" />
                <circle
                  cx="19.5"
                  cy="22"
                  r="2"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
              <span className="text-[13px] font-semibold tracking-[0.12em]">
                PARIKSHA
              </span>
              <span className="hidden border-l border-ink-rule pl-2.5 font-mono text-[10px] text-ink-muted sm:inline dark:border-ink-darkRule">
                KA / IN
              </span>
            </Link>

            <nav
              ref={navRef}
              className="relative hidden items-center gap-6 text-[13px] md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    ref={(el) => {
                      linkRefs.current[item.href] = el;
                    }}
                    className={`py-3.5 font-medium transition-colors ${
                      isActive
                        ? "text-ink dark:text-[#F2F1EC]"
                        : "text-ink-muted hover:text-ink dark:hover:text-[#F2F1EC]"
                    } ${item.isAdmin ? "inline-flex items-center gap-1.5" : ""}`}
                  >
                    <span>{item.label}</span>
                    {item.isAdmin && unverifiedCount > 0 && (
                      <span
                        id="nav-admin-badge"
                        className="font-mono text-[10px] font-semibold text-signal-rust"
                      >
                        {unverifiedCount}
                      </span>
                    )}
                  </Link>
                );
              })}
              <span
                id="nav-indicator"
                ref={indicatorRef}
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-ink dark:bg-[#F2F1EC]"
              />
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              data-cursor="FIND"
              aria-label="Open search palette"
              className="inline-flex h-8 items-center gap-3 rounded-[3px] border border-ink-rule bg-paper-card px-2.5 text-xs text-ink-muted transition-colors hover:border-ink/40 hover:text-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:border-white/30 dark:hover:text-[#F2F1EC]"
            >
              <span className="inline-flex items-center gap-1.5">
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <span className="hidden sm:inline">Search</span>
              </span>
              <kbd className="font-mono text-[10px] text-ink-faint">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Switch Light / Dark"
              aria-label="Switch Light or Dark theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-ink-rule bg-paper-card text-ink-muted transition-colors hover:text-ink dark:border-ink-darkRule dark:bg-paper-darkCard dark:hover:text-[#F2F1EC]"
            >
              <svg
                className="hidden h-3.5 w-3.5 dark:block"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg
                className="block h-3.5 w-3.5 dark:hidden"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <nav className="flex gap-5 overflow-x-auto border-t border-ink-rule px-4 text-xs md:hidden dark:border-ink-darkRule">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap py-3 font-medium ${
                  isActive
                    ? "text-ink underline decoration-2 underline-offset-4 dark:text-[#F2F1EC]"
                    : "text-ink-muted"
                } ${item.isAdmin ? "inline-flex items-center gap-1.5" : ""}`}
              >
                <span>{item.label}</span>
                {item.isAdmin && unverifiedCount > 0 && (
                  <span className="font-mono text-[10px] font-semibold text-signal-rust">
                    {unverifiedCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Scroll Progress Hairline */}
        <div className="h-[2px] w-full overflow-hidden bg-transparent">
          <div
            id="scroll-progress"
            className="h-full w-full bg-ink dark:bg-[#F2F1EC]"
          />
        </div>
      </header>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </>
  );
}
