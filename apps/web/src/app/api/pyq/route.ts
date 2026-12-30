import { NextRequest, NextResponse } from "next/server";
import { getPyqPapers } from "@/lib/data";
import type { ExamBoard, ExamLevel, PaperLanguage } from "@/lib/types";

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
const VALID_LANGUAGES = new Set<PaperLanguage>(["en", "kn", "bilingual"]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const examSlug = searchParams.get("examSlug")?.trim() || undefined;
  const stage = searchParams.get("stage")?.trim() || undefined;

  const rawYear = searchParams.get("year")?.trim();
  const parsedYear = rawYear ? Number(rawYear) : undefined;
  const year =
    parsedYear && Number.isInteger(parsedYear) ? parsedYear : undefined;

  const rawLevel = searchParams.get("level")?.trim();
  const level =
    rawLevel && VALID_LEVELS.has(rawLevel as ExamLevel)
      ? (rawLevel as ExamLevel)
      : undefined;

  const rawBoard = searchParams.get("board")?.trim();
  const board =
    rawBoard && VALID_BOARDS.has(rawBoard as ExamBoard)
      ? (rawBoard as ExamBoard)
      : undefined;

  const rawLang = searchParams.get("language")?.trim();
  const language =
    rawLang && VALID_LANGUAGES.has(rawLang as PaperLanguage)
      ? (rawLang as PaperLanguage)
      : undefined;

  const papers = await getPyqPapers({
    examSlug,
    year,
    board,
    level,
    stage,
    language,
  });

  return NextResponse.json(
    {
      papers,
      total: papers.length,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
