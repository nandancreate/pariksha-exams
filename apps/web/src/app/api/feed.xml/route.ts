import { NextResponse } from "next/server";
import { getExams } from "@/lib/data";
import { getBaseUrl } from "@/lib/site";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc822Date(isoDate: string | null | undefined, fallback: Date): string {
  if (!isoDate) return fallback.toUTCString();
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? fallback.toUTCString()
    : parsed.toUTCString();
}

export async function GET() {
  const baseUrl = getBaseUrl();
  const now = new Date();
  const exams = await getExams();

  const items: string[] = [];

  for (const exam of exams) {
    for (const cycle of exam.cycles) {
      const link = `${baseUrl}/exams/${exam.slug}`;
      const guid = `${exam.slug}-${cycle.year}-${cycle.status.toLowerCase().replace(/\s+/g, "-")}`;
      const title = `${exam.name} (${cycle.year}) — ${cycle.status}`;

      const details: string[] = [
        `Board: ${exam.board}`,
        `Level: ${exam.level === "STATE_KA" ? "Karnataka State" : "Central Govt"}`,
        `Status: ${cycle.status}`,
      ];
      if (cycle.notificationDate) {
        details.push(`Notification: ${cycle.notificationDate}`);
      }
      if (cycle.applyStart || cycle.applyEnd) {
        details.push(
          `Apply Window: ${cycle.applyStart ?? "TBD"} to ${cycle.applyEnd ?? "TBD"}`
        );
      }
      if (cycle.examDate) {
        details.push(`Exam Date: ${cycle.examDate}`);
      }

      const pubDate = toRfc822Date(
        cycle.notificationDate ?? cycle.applyStart ?? cycle.examDate,
        now
      );

      items.push(
        [
          "    <item>",
          `      <title>${escapeXml(title)}</title>`,
          `      <link>${escapeXml(link)}</link>`,
          `      <guid isPermaLink="false">${escapeXml(guid)}</guid>`,
          `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
          `      <description>${escapeXml(details.join(" | "))}</description>`,
          "    </item>",
        ].join("\n")
      );
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>PARIKSHA — Karnataka &amp; Central Govt Exam Updates</title>",
    `    <link>${escapeXml(baseUrl)}</link>`,
    "    <description>Official lifecycle updates, application deadlines, admit cards, and exam dates for Karnataka (KPSC, KEA, KSP) and Central (UPSC, SSC, IBPS, RRB) exams.</description>",
    "    <language>en-in</language>",
    `    <lastBuildDate>${escapeXml(now.toUTCString())}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(`${baseUrl}/api/feed.xml`)}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
