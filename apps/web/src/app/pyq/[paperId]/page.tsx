import { EXAM_REFERENCE_DATA } from "@exams/db/seed";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PaperWorkspaceClient } from "@/components/PaperWorkspaceClient";
import { getPyqPaperById } from "@/lib/data";
import { getBaseUrl, safeJsonLd } from "@/lib/site";
import type { ExamCutoffRow } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ paperId: string }>;
}): Promise<Metadata> {
  const { paperId } = await params;
  const numericId = Number(paperId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { title: "PYQ Paper — PARIKSHA" };
  }
  const detail = await getPyqPaperById(numericId);
  if (!detail) {
    return { title: "PYQ Paper Not Found — PARIKSHA" };
  }
  const { paper, questions } = detail;
  return {
    title: `${paper.examName} ${paper.year} ${paper.stage} PYQ — PARIKSHA`,
    description: `Practice ${questions.length} verified previous year questions for ${paper.examName} (${paper.year} · ${paper.stage}) in Reader & CBT Mock mode.`,
  };
}

export default async function PaperDetailPage({
  params,
}: {
  params: Promise<{ paperId: string }>;
}) {
  const { paperId } = await params;
  const numericId = Number(paperId);
  const detail =
    Number.isInteger(numericId) && numericId > 0
      ? await getPyqPaperById(numericId)
      : null;

  const cutoffsBySlug: Record<string, ExamCutoffRow[]> = {};
  for (const [slug, data] of Object.entries(EXAM_REFERENCE_DATA)) {
    cutoffsBySlug[slug] = data.cutoffs;
  }

  const baseUrl = getBaseUrl();
  const quizJsonLd = detail
    ? {
        "@context": "https://schema.org",
        "@type": "Quiz",
        name: `${detail.paper.examName} ${detail.paper.year} ${detail.paper.stage}${detail.paper.shift ? ` (${detail.paper.shift})` : ""}`,
        description: `Previous Year Question Paper and official answer key for ${detail.paper.examName} (${detail.paper.board}), ${detail.paper.year} ${detail.paper.stage}.`,
        url: `${baseUrl}/pyq/${detail.paper.id}`,
        inLanguage:
          detail.paper.language === "bilingual"
            ? ["en", "kn"]
            : [detail.paper.language],
        numberOfQuestions: detail.questions.length,
        educationalAlignment: {
          "@type": "AlignmentObject",
          alignmentType: "educationalSubject",
          targetName: detail.paper.examName,
        },
        hasPart: detail.questions.slice(0, 25).map((q) => {
          const correctOpt = q.options.find(
            (opt) => opt.key === q.correctOption
          );
          return {
            "@type": "Question",
            name: q.questionEn || q.questionKn || `Question ${q.qNumber}`,
            eduQuestionType: "Multiple choice",
            suggestedAnswer: q.options.map((opt) => ({
              "@type": "Answer",
              text: `${opt.key}. ${opt.text_en || opt.text_kn || ""}`.trim(),
            })),
            ...(correctOpt
              ? {
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: `${correctOpt.key}. ${correctOpt.text_en || correctOpt.text_kn || ""}`.trim(),
                  },
                }
              : {}),
          };
        }),
      }
    : null;

  return (
    <>
      {quizJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(quizJsonLd) }}
        />
      )}
      <Suspense
        fallback={
          <div className="rounded-[3px] border border-ink-rule bg-paper-card p-8 text-center font-mono text-xs text-ink-muted dark:border-ink-darkRule dark:bg-paper-darkCard">
            Loading paper workspace...
          </div>
        }
      >
        <PaperWorkspaceClient paperId={paperId} cutoffsBySlug={cutoffsBySlug} />
      </Suspense>
    </>
  );
}
