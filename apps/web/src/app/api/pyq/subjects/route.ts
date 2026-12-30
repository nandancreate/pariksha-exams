import { NextRequest, NextResponse } from "next/server";
import { getPyqSubjects } from "@/lib/data";

export async function GET(request: NextRequest) {
  const subject = request.nextUrl.searchParams.get("subject")?.trim() || undefined;
  const data = await getPyqSubjects(subject);

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
