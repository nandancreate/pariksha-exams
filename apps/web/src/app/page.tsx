import { SEED_CYCLES, SEED_EXAMS } from "@exams/db/seed";
import {
  ExamTrackerClient,
  type ExamTrackerRow,
} from "@/components/ExamTrackerClient";

export default function HomePage() {
  const cycleBySlug = new Map(SEED_CYCLES.map((c) => [c.examSlug, c]));

  const initialRows: ExamTrackerRow[] = SEED_EXAMS.map((exam) => {
    const cycle = cycleBySlug.get(exam.slug);
    return {
      slug: exam.slug,
      name: exam.name,
      board: exam.board,
      level: exam.level,
      negativeMarkingRatio: exam.negativeMarkingRatio,
      officialUrl: exam.officialUrl,
      year: cycle?.year ?? null,
      status: cycle?.status ?? "Upcoming",
      applyStart: cycle?.applyStart ?? null,
      applyEnd: cycle?.applyEnd ?? null,
      examDate: cycle?.examDate ?? null,
    };
  });

  return <ExamTrackerClient initialRows={initialRows} />;
}
