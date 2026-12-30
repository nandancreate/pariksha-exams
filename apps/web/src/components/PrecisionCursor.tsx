"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function PrecisionCursor() {
  const pathname = usePathname();

  // Scroll progress hairline + parallax + reveal observer
  useEffect(() => {
    let scrollTicking = false;

    function updateScroll() {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
      const bar = document.getElementById("scroll-progress");
      if (bar) {
        bar.style.transform = `scaleX(${progress})`;
      }

      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const speed = parseFloat(el.dataset.parallax ?? "0") || 0;
        el.style.transform = `translate3d(0, ${(scrollTop * speed).toFixed(1)}px, 0)`;
      });
      scrollTicking = false;
    }

    function onScroll() {
      if (!scrollTicking) {
        window.requestAnimationFrame(updateScroll);
        scrollTicking = true;
      }
    }

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // IntersectionObserver for [data-reveal] elements
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -16px 0px" }
    );

    els.forEach((el) => {
      if (!el.classList.contains("is-visible")) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [pathname]);

  // Precision cursor (fine pointer only)
  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    if (!finePointer) return;

    const dot = document.getElementById("cursor-dot");
    const ring = document.getElementById("cursor-ring");
    const labelEl = document.getElementById("cursor-label");
    if (!dot || !ring || !labelEl) return;

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let rafId = 0;

    function onMouseMove(e: MouseEvent) {
      if (!dot || !ring || !labelEl) return;
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest(
        "button, a, select, input, [data-cursor]"
      );
      const labeled = target?.closest<HTMLElement>("[data-cursor]");

      if (labeled && labeled.dataset.cursor) {
        ring.classList.add("has-label");
        ring.classList.remove("is-hover");
        labelEl.textContent = labeled.dataset.cursor;
        dot.style.opacity = "0";
      } else if (interactive) {
        ring.classList.remove("has-label");
        ring.classList.add("is-hover");
        labelEl.textContent = "";
        dot.style.opacity = "1";
      } else {
        ring.classList.remove("has-label", "is-hover");
        labelEl.textContent = "";
        dot.style.opacity = "1";
      }
    }

    function onMouseLeave() {
      if (dot && ring) {
        dot.style.opacity = "0";
        ring.style.opacity = "0";
      }
    }

    function onMouseEnter() {
      if (dot && ring) {
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }
    }

    function tick() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (ring) {
        ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    }

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseenter", onMouseEnter);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseenter", onMouseEnter);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <div id="cursor-dot" aria-hidden="true" />
      <div id="cursor-ring" aria-hidden="true">
        <span
          id="cursor-label"
          className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em]"
        />
      </div>
    </>
  );
}
