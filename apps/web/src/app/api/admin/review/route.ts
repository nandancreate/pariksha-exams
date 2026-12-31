import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getAdminReviewData,
  updateAdminCycle,
  updateAdminQuestion,
} from "@/lib/data";
import { parseIsoDateUtc } from "@/lib/eligibility";
import type { ExamCycleStatus } from "@/lib/types";

const STATUS_ALIASES: Record<string, ExamCycleStatus> = {
  UPCOMING: "Upcoming",
  Upcoming: "Upcoming",
  NOTIFICATION_OUT: "Notification Out",
  "Notification Out": "Notification Out",
  APPLICATION_OPEN: "Application Open",
  "Application Open": "Application Open",
  ADMIT_CARD: "Admit Card",
  "Admit Card": "Admit Card",
  EXAM_DATE: "Exam Date",
  "Exam Date": "Exam Date",
  ANSWER_KEY: "Answer Key",
  "Answer Key": "Answer Key",
  RESULT: "Result",
  Result: "Result",
  CLOSED: "Closed",
  Closed: "Closed",
};

const VALID_OPTIONS = new Set<"A" | "B" | "C" | "D">(["A", "B", "C", "D"]);

function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function checkAdminAuth(request: NextRequest): NextResponse | null {
  const configuredSecret = process.env.ADMIN_SECRET?.trim();
  if (!configuredSecret) {
    if (
      process.env.VERCEL_ENV === "production" ||
      process.env.VERCEL === "1"
    ) {
      return NextResponse.json(
        { error: "Admin endpoint disabled: ADMIN_SECRET not configured" },
        { status: 503 }
      );
    }
    return null;
  }

  const provided = request.headers.get("x-admin-secret")?.trim() ?? "";
  if (
    !provided ||
    !timingSafeEqual(sha256Digest(provided), sha256Digest(configuredSecret))
  ) {
    return NextResponse.json(
      { error: "Unauthorized: invalid or missing x-admin-secret" },
      { status: 401 }
    );
  }

  return null;
}

function normalizeNullableHttpUrl(
  value: unknown
): { ok: true; value: string | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false };
  }
}

function normalizeNullableDate(
  value: unknown
): { ok: true; value: string | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  if (!parseIsoDateUtc(trimmed)) return { ok: false };
  return { ok: true, value: trimmed };
}

export async function GET(request: NextRequest) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  const data = await getAdminReviewData();
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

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
  const type = payload.type;

  if (type === "question") {
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid question id. Expected a positive integer." },
        { status: 400 }
      );
    }

    let correctOption: "A" | "B" | "C" | "D" | undefined;
    if (payload.correctOption !== undefined) {
      if (
        typeof payload.correctOption !== "string" ||
        !VALID_OPTIONS.has(
          payload.correctOption.trim().toUpperCase() as "A" | "B" | "C" | "D"
        )
      ) {
        return NextResponse.json(
          { error: "correctOption must be A, B, C, or D." },
          { status: 400 }
        );
      }
      correctOption = payload.correctOption.trim().toUpperCase() as
        | "A"
        | "B"
        | "C"
        | "D";
    }

    const updated = await updateAdminQuestion({
      id,
      questionEn:
        typeof payload.questionEn === "string"
          ? payload.questionEn.trim()
          : undefined,
      questionKn:
        payload.questionKn === null
          ? null
          : typeof payload.questionKn === "string"
            ? payload.questionKn.trim() || null
            : undefined,
      correctOption,
      subject:
        typeof payload.subject === "string"
          ? payload.subject.trim()
          : undefined,
      explanation:
        payload.explanation === null
          ? null
          : typeof payload.explanation === "string"
            ? payload.explanation.trim() || null
            : undefined,
      verified:
        typeof payload.verified === "boolean" ? payload.verified : true,
    });

    if (!updated) {
      return NextResponse.json(
        { error: `Question ${id} not found` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      type: "question",
      question: updated,
    });
  }

  if (type === "cycle") {
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid cycle id. Expected a positive integer." },
        { status: 400 }
      );
    }

    let status: ExamCycleStatus | undefined;
    if (payload.status !== undefined) {
      if (typeof payload.status !== "string") {
        return NextResponse.json(
          { error: "Invalid status value." },
          { status: 400 }
        );
      }
      const mapped = STATUS_ALIASES[payload.status.trim()];
      if (!mapped) {
        return NextResponse.json(
          {
            error:
              "Invalid cycle status. Expected Upcoming, Notification Out, Application Open, Admit Card, Exam Date, Answer Key, Result, or Closed.",
          },
          { status: 400 }
        );
      }
      status = mapped;
    }

    const notificationDate = normalizeNullableDate(payload.notificationDate);
    const applyStart = normalizeNullableDate(payload.applyStart);
    const applyEnd = normalizeNullableDate(payload.applyEnd);
    const examDate = normalizeNullableDate(payload.examDate);
    const notificationPdfUrl = normalizeNullableHttpUrl(
      payload.notificationPdfUrl
    );

    if (
      !notificationDate.ok ||
      !applyStart.ok ||
      !applyEnd.ok ||
      !examDate.ok
    ) {
      return NextResponse.json(
        { error: "Invalid date format. Expected YYYY-MM-DD or null." },
        { status: 400 }
      );
    }

    if (!notificationPdfUrl.ok) {
      return NextResponse.json(
        { error: "Invalid notificationPdfUrl. Expected http:// or https:// URL." },
        { status: 400 }
      );
    }

    const updated = await updateAdminCycle({
      id,
      status,
      notificationDate: notificationDate.value,
      applyStart: applyStart.value,
      applyEnd: applyEnd.value,
      examDate: examDate.value,
      notificationPdfUrl: notificationPdfUrl.value,
    });

    if (!updated) {
      return NextResponse.json(
        { error: `Exam cycle ${id} not found` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      type: "cycle",
      cycle: updated,
    });
  }

  return NextResponse.json(
    { error: 'Invalid type. Expected "question" or "cycle".' },
    { status: 400 }
  );
}
