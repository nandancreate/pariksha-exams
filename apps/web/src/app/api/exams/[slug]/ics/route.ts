import { NextRequest, NextResponse } from "next/server";
import { getExamBySlug } from "@/lib/data";
import { generateExamIcs } from "@/lib/ics";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const exam = await getExamBySlug(slug);

  if (!exam) {
    return NextResponse.json(
      { error: `Exam "${slug}" not found` },
      { status: 404 }
    );
  }

  const { content, eventCount } = generateExamIcs(exam);
  if (eventCount === 0) {
    return NextResponse.json(
      { error: `No scheduled dates available for "${exam.slug}"` },
      { status: 404 }
    );
  }

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exam.slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
