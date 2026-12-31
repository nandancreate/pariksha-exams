import type { ExamWithCycles } from "./types";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatIcsDate(isoDate: string): string {
  return isoDate.replace(/-/g, "");
}

function nextDayIcsDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return formatIcsDate(isoDate);
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1)
  );
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function formatUtcTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let remaining = line;
  parts.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  while (remaining.length > 0) {
    parts.push(` ${remaining.slice(0, 74)}`);
    remaining = remaining.slice(74);
  }
  return parts.join("\r\n");
}

export interface IcsEventInput {
  uid: string;
  date: string; // YYYY-MM-DD
  summary: string;
  description: string;
  url?: string | null;
}

export function buildIcsEventLines(
  event: IcsEventInput,
  dtStamp: string
): string[] {
  const lines = [
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(event.uid)}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${formatIcsDate(event.date)}`,
    `DTEND;VALUE=DATE:${nextDayIcsDate(event.date)}`,
    `SUMMARY:${escapeIcsText(event.summary)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
  ];

  if (event.url) {
    const safeUrl = event.url.replace(/[\r\n]/g, "").trim();
    if (safeUrl) {
      lines.push(`URL:${safeUrl}`);
    }
  }

  lines.push("END:VEVENT");
  return lines;
}

export function generateExamIcs(
  exam: ExamWithCycles,
  now: Date = new Date()
): { content: string; eventCount: number } {
  const dtStamp = formatUtcTimestamp(now);
  const events: IcsEventInput[] = [];

  for (const cycle of exam.cycles) {
    if (cycle.applyEnd) {
      events.push({
        uid: `${exam.slug}-${cycle.year}-apply-end@exams.local`,
        date: cycle.applyEnd,
        summary: `${exam.name} (${cycle.year}) — Application Deadline`,
        description: `Last date to apply for ${exam.name} (${exam.board}). Official portal: ${exam.officialUrl}`,
        url: cycle.notificationPdfUrl ?? exam.officialUrl,
      });
    }

    if (cycle.examDate) {
      events.push({
        uid: `${exam.slug}-${cycle.year}-exam-date@exams.local`,
        date: cycle.examDate,
        summary: `${exam.name} (${cycle.year}) — Exam Date`,
        description: `Scheduled examination date for ${exam.name} (${exam.board}). Official portal: ${exam.officialUrl}`,
        url: cycle.notificationPdfUrl ?? exam.officialUrl,
      });
    }
  }

  const rawLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Karnataka and Central Exams Tracker//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(exam.name)}`,
  ];

  for (const event of events) {
    rawLines.push(...buildIcsEventLines(event, dtStamp));
  }

  rawLines.push("END:VCALENDAR");

  const content = `${rawLines.map(foldIcsLine).join("\r\n")}\r\n`;
  return { content, eventCount: events.length };
}
