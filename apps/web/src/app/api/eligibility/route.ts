import { NextRequest, NextResponse } from "next/server";
import {
  CENTRAL_CATEGORIES,
  KARNATAKA_CATEGORIES,
  checkEligibility,
  parseIsoDateUtc,
  type EducationLevel,
  type EligibilityCategory,
  type EligibilityInput,
  type KarnatakaCadre,
} from "@/lib/eligibility";
import type { ExamLevel } from "@/lib/types";

const VALID_CATEGORIES = new Set<string>([
  ...KARNATAKA_CATEGORIES,
  ...CENTRAL_CATEGORIES,
]);

const VALID_EDUCATION = new Set<EducationLevel>([
  "SSLC_10",
  "PUC_12",
  "DIPLOMA",
  "GRADUATE",
  "POST_GRADUATE",
]);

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
  const category =
    typeof payload.category === "string" ? payload.category.trim() : "";
  const dateOfBirth =
    typeof payload.dateOfBirth === "string" ? payload.dateOfBirth.trim() : "";
  const education =
    typeof payload.education === "string" ? payload.education.trim() : "";

  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json(
      {
        error:
          "Invalid category. Expected GM, 2A, 2B, 3A, 3B, SC, ST (Karnataka) or UR, OBC, EWS, SC, ST (Central).",
      },
      { status: 400 }
    );
  }

  if (!parseIsoDateUtc(dateOfBirth)) {
    return NextResponse.json(
      { error: "Invalid dateOfBirth. Expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  if (!VALID_EDUCATION.has(education as EducationLevel)) {
    return NextResponse.json(
      {
        error:
          "Invalid education. Expected SSLC_10, PUC_12, DIPLOMA, GRADUATE, or POST_GRADUATE.",
      },
      { status: 400 }
    );
  }

  const referenceDate =
    typeof payload.referenceDate === "string" && payload.referenceDate.trim()
      ? payload.referenceDate.trim()
      : undefined;

  if (referenceDate && !parseIsoDateUtc(referenceDate)) {
    return NextResponse.json(
      { error: "Invalid referenceDate. Expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  const jurisdiction =
    payload.jurisdiction === "STATE_KA" || payload.jurisdiction === "CENTRAL"
      ? (payload.jurisdiction as ExamLevel)
      : undefined;

  let cadre: KarnatakaCadre | undefined;
  if (payload.cadre !== undefined && payload.cadre !== null && payload.cadre !== "") {
    if (payload.cadre !== "RPC" && payload.cadre !== "HK") {
      return NextResponse.json(
        { error: 'Invalid cadre. Expected "RPC" or "HK".' },
        { status: 400 }
      );
    }
    cadre = payload.cadre;
  }

  const input: EligibilityInput = {
    examSlug:
      typeof payload.examSlug === "string" && payload.examSlug.trim()
        ? payload.examSlug.trim()
        : undefined,
    jurisdiction,
    category: category as EligibilityCategory,
    dateOfBirth,
    education: education as EducationLevel,
    referenceDate,
    cadre,
    isPwd: Boolean(payload.isPwd),
    isExServiceman: Boolean(payload.isExServiceman),
    isRuralOrKannadaMedium: Boolean(payload.isRuralOrKannadaMedium),
  };

  const results = checkEligibility(input);

  return NextResponse.json({
    results,
    summary: {
      totalChecked: results.length,
      eligibleCount: results.filter((r) => r.eligible).length,
    },
  });
}
