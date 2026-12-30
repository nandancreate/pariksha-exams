import { NextRequest, NextResponse } from "next/server";
import { getPyqPaperById } from "@/lib/data";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ paperId: string }> }
) {
  const { paperId } = await context.params;
  const numericId = Number(paperId);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json(
      { error: "Invalid paperId. Expected a positive integer." },
      { status: 400 }
    );
  }

  const detail = await getPyqPaperById(numericId);
  if (!detail) {
    return NextResponse.json(
      { error: `PYQ paper ${numericId} not found` },
      { status: 404 }
    );
  }

  return NextResponse.json(detail, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
