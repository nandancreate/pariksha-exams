import { NextRequest, NextResponse } from "next/server";
import { getExams, isDatabaseConfigured } from "@/lib/data";
import type { ExamBoard, ExamCycleStatus, ExamLevel } from "@/lib/types";

const VALID_LEVELS = new Set<ExamLevel>(["STATE_KA", "CENTRAL"]);
const VALID_BOARDS = new Set<ExamBoard>([
  "KPSC",
  "KEA",
  "KSP",
  "UPSC",
  "SSC",
  "IBPS",
  "RRB",
]);
const VALID_STATUSES = new Set<ExamCycleStatus>([
  "Upcoming",
  "Notification Out",
  "Application Open",
  "Admit Card",
  "Exam Date",
  "Answer Key",
  "Result",
  "Closed",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const rawLevel = searchParams.get("level")?.trim();
  const rawBoard = searchParams.get("board")?.trim();
  const rawStatus = searchParams.get("status")?.trim();
  const q = searchParams.get("q")?.trim() || undefined;

  const level =
    rawLevel && VALID_LEVELS.has(rawLevel as ExamLevel)
      ? (rawLevel as ExamLevel)
      : undefined;
  const board =
    rawBoard && VALID_BOARDS.has(rawBoard as ExamBoard)
      ? (rawBoard as ExamBoard)
      : undefined;
  const status =
    rawStatus && VALID_STATUSES.has(rawStatus as ExamCycleStatus)
      ? (rawStatus as ExamCycleStatus)
      : undefined;

  const exams = await getExams({ level, board, status, q });

  return NextResponse.json(
    {
      exams,
      total: exams.length,
      source: isDatabaseConfigured() ? "database" : "seed",
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
