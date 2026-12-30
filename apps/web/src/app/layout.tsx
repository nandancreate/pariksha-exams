import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Noto_Sans_Kannada,
} from "next/font/google";
import { Footer } from "@/components/Footer";
import { PrecisionCursor } from "@/components/PrecisionCursor";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { ToastHost } from "@/components/Toast";
import { TopNav } from "@/components/TopNav";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const notoSansKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-kannada",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PARIKSHA — Karnataka & Central Govt Exam Tracker & PYQ Archive",
  description:
    "PARIKSHA: Official notification cycles, verified final answer keys, and bilingual Kannada–English previous year question papers for KPSC, KEA, KSP, UPSC, SSC, IBPS, and RRB.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`light ${ibmPlexSans.variable} ${ibmPlexMono.variable} ${notoSansKannada.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pariksha_theme');if(t==='dark'){document.documentElement.classList.remove('light');document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-paper text-ink selection:bg-ink selection:text-paper dark:bg-paper-dark dark:text-[#F2F1EC] dark:selection:bg-[#F2F1EC] dark:selection:text-ink">
        <PrecisionCursor />
        <TopNav />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <Footer />
        <ToastHost />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
