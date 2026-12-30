"use client";

import { useEffect, useRef, useState } from "react";

export function showToast(message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("pariksha:toast", { detail: message }));
  }
}

export function ToastHost() {
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    function handleToast(e: Event) {
      const custom = e as CustomEvent<string>;
      setMessage(custom.detail ?? "");
      setVisible(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 2200);
    }

    window.addEventListener("pariksha:toast", handleToast);
    return () => {
      window.removeEventListener("pariksha:toast", handleToast);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div
      id="toast"
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-[calc(100vw-2.5rem)] rounded-[3px] bg-ink px-3.5 py-2 font-mono text-xs text-paper shadow-md dark:bg-[#F2F1EC] dark:text-ink ${
        visible ? "" : "toast-hidden"
      }`}
    >
      {message}
    </div>
  );
}
