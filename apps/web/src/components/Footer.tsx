const OFFICIAL_PORTALS = [
  { label: "KPSC", href: "https://kpsc.kar.nic.in" },
  { label: "KEA", href: "https://cetonline.karnataka.gov.in/kea/" },
  { label: "UPSC", href: "https://upsc.gov.in" },
  { label: "SSC", href: "https://ssc.gov.in" },
];

export function Footer() {
  return (
    <footer className="mt-12 border-t border-ink-rule bg-paper-card/60 dark:border-ink-darkRule dark:bg-paper-darkCard/60">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <p className="max-w-2xl leading-relaxed">
          Independent educational archive — not affiliated with KPSC, KEA, KSP,
          UPSC, or SSC. Always verify final dates on official portals.
        </p>
        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
          {OFFICIAL_PORTALS.map((portal) => (
            <a
              key={portal.label}
              href={portal.href}
              target="_blank"
              rel="noreferrer"
              className="text-ink-muted underline-offset-4 hover:text-ink hover:underline dark:hover:text-[#F2F1EC]"
            >
              {portal.label} ↗
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
