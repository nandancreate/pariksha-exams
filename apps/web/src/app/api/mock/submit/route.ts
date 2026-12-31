import { NextRequest, NextResponse } from "next/server";
import { getPyqPaperById, saveMockAttempt } from "@/lib/data";
import { scoreMockTest } from "@/lib/scoring";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Request body must be an object" },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const paperId = Number(payload.paperId);

  if (!Number.isInteger(paperId) || paperId <= 0) {
    return NextResponse.json(
      { error: "Invalid paperId. Expected a positive integer." },
      { status: 400 }
    );
  }

  if (
    !payload.answers ||
    typeof payload.answers !== "object" ||
    Array.isArray(payload.answers)
  ) {
    return NextResponse.json(
      { error: "answers must be an object mapping questionId to option" },
      { status: 400 }
    );
  }

  if (Object.keys(payload.answers).length > 500) {
    return NextResponse.json(
      { error: "answers exceeds maximum of 500 entries" },
      { status: 400 }
    );
  }

  const rawTime = Number(payload.timeTakenSeconds ?? 0);
  const timeTakenSeconds =
    Number.isFinite(rawTime) && rawTime >= 0 ? Math.floor(rawTime) : 0;

  const detail = await getPyqPaperById(paperId);
  if (!detail) {
    return NextResponse.json(
      { error: `PYQ paper ${paperId} not found` },
      { status: 404 }
    );
  }

  const answers = payload.answers as Record<string, string | null>;
  const result = scoreMockTest(detail.questions, answers, {
    negativeMarkingRatio: detail.paper.negativeMarkingRatio,
  });

  const saved = await saveMockAttempt({
    paperId,
    score: result.score,
    totalQuestions: result.totalQuestions,
    correctCount: result.correctCount,
    wrongCount: result.wrongCount,
    unansweredCount: result.unansweredCount,
    answersJson: answers,
    timeTakenSeconds,
  });

  return NextResponse.json({
    paperId,
    attemptId: saved.attemptId,
    persisted: saved.persisted,
    timeTakenSeconds,
    ...result,
  });
}
