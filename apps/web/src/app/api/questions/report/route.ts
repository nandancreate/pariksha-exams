import { NextRequest, NextResponse } from "next/server";
import { reportQuestion } from "@/lib/data";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be an object" },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const questionId = Number(payload.questionId);
  const reason =
    typeof payload.reason === "string" ? payload.reason.trim() : "";

  if (!Number.isInteger(questionId) || questionId <= 0) {
    return NextResponse.json(
      { error: "Invalid questionId. Expected a positive integer." },
      { status: 400 }
    );
  }

  if (reason.length < 3 || reason.length > 500) {
    return NextResponse.json(
      { error: "reason must be between 3 and 500 characters." },
      { status: 400 }
    );
  }

  const result = await reportQuestion({ questionId, reason });
  if (!result) {
    return NextResponse.json(
      { error: `Question ${questionId} not found` },
      { status: 404 }
    );
  }

  return NextResponse.json(result, { status: 200 });
}
