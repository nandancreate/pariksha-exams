import { desc, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema.js";
import { exams, pyqPapers, questions } from "./schema.js";

export type DbClient = NodePgDatabase<typeof schema>;

export async function searchExams(db: DbClient, query: string, limit = 10) {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  return db
    .select({
      id: exams.id,
      slug: exams.slug,
      name: exams.name,
      board: exams.board,
      level: exams.level,
      officialUrl: exams.officialUrl,
      rank: sql<number>`ts_rank(${exams.searchVector}, websearch_to_tsquery('english', ${trimmed}))`,
    })
    .from(exams)
    .where(
      sql`${exams.searchVector} @@ websearch_to_tsquery('english', ${trimmed})`
    )
    .orderBy(
      desc(
        sql`ts_rank(${exams.searchVector}, websearch_to_tsquery('english', ${trimmed}))`
      )
    )
    .limit(limit);
}

export async function searchQuestions(
  db: DbClient,
  query: string,
  limit = 20
) {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  return db
    .select({
      id: questions.id,
      paperId: questions.paperId,
      qNumber: questions.qNumber,
      questionEn: questions.questionEn,
      questionKn: questions.questionKn,
      subject: questions.subject,
      correctOption: questions.correctOption,
      year: pyqPapers.year,
      stage: pyqPapers.stage,
      examId: pyqPapers.examId,
      rank: sql<number>`ts_rank(${questions.searchVector}, websearch_to_tsquery('simple', ${trimmed}))`,
    })
    .from(questions)
    .innerJoin(pyqPapers, sql`${questions.paperId} = ${pyqPapers.id}`)
    .where(
      sql`${questions.searchVector} @@ websearch_to_tsquery('simple', ${trimmed})`
    )
    .orderBy(
      desc(
        sql`ts_rank(${questions.searchVector}, websearch_to_tsquery('simple', ${trimmed}))`
      )
    )
    .limit(limit);
}
