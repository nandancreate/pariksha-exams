import { NextRequest, NextResponse } from "next/server";
import { getExamDetailBySlug } from "@/lib/data";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const detail = await getExamDetailBySlug(slug);

  if (!detail) {
    return NextResponse.json(
      { error: `Exam "${slug}" not found` },
      { status: 404 }
    );
  }

  return NextResponse.json(detail, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
