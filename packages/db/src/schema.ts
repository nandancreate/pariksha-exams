import { relations, sql, type SQL } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const examBoardEnum = pgEnum("exam_board", [
  "KPSC",
  "KEA",
  "KSP",
  "UPSC",
  "SSC",
  "IBPS",
  "RRB",
]);

export const examLevelEnum = pgEnum("exam_level", ["STATE_KA", "CENTRAL"]);

export const examCycleStatusEnum = pgEnum("exam_cycle_status", [
  "Upcoming",
  "Notification Out",
  "Application Open",
  "Admit Card",
  "Exam Date",
  "Answer Key",
  "Result",
  "Closed",
]);

export const paperLanguageEnum = pgEnum("paper_language", [
  "en",
  "kn",
  "bilingual",
]);

export type ExamBoard = (typeof examBoardEnum.enumValues)[number];
export type ExamLevel = (typeof examLevelEnum.enumValues)[number];
export type ExamCycleStatus = (typeof examCycleStatusEnum.enumValues)[number];
export type PaperLanguage = (typeof paperLanguageEnum.enumValues)[number];

export interface QuestionOption {
  key: "A" | "B" | "C" | "D";
  text_en: string;
  text_kn?: string | null;
}

export const exams = pgTable(
  "exams",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    board: examBoardEnum("board").notNull(),
    level: examLevelEnum("level").notNull(),
    negativeMarkingRatio: numeric("negative_marking_ratio", {
      precision: 6,
      scale: 4,
    })
      .notNull()
      .default("0.2500"),
    officialUrl: text("official_url").notNull(),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`to_tsvector('english', coalesce(${exams.name}, '') || ' ' || coalesce(${exams.board}::text, '') || ' ' || coalesce(${exams.slug}, ''))`
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("exams_slug_idx").on(table.slug),
    index("exams_board_level_idx").on(table.board, table.level),
    index("exams_search_idx").using("gin", table.searchVector),
  ]
);

export const examCycles = pgTable(
  "exam_cycles",
  {
    id: serial("id").primaryKey(),
    examId: integer("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    status: examCycleStatusEnum("status").notNull().default("Upcoming"),
    notificationDate: date("notification_date"),
    applyStart: date("apply_start"),
    applyEnd: date("apply_end"),
    examDate: date("exam_date"),
    notificationPdfUrl: text("notification_pdf_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("exam_cycles_exam_year_idx").on(table.examId, table.year),
    index("exam_cycles_status_idx").on(table.status),
  ]
);

export const pyqPapers = pgTable(
  "pyq_papers",
  {
    id: serial("id").primaryKey(),
    examId: integer("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    stage: text("stage").notNull(),
    shift: text("shift"),
    language: paperLanguageEnum("language").notNull().default("en"),
    pdfUrl: text("pdf_url"),
    answerKeyUrl: text("answer_key_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("pyq_papers_exam_year_idx").on(table.examId, table.year),
  ]
);

export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    paperId: integer("paper_id")
      .notNull()
      .references(() => pyqPapers.id, { onDelete: "cascade" }),
    qNumber: integer("q_number").notNull(),
    questionEn: text("question_en").notNull(),
    questionKn: text("question_kn"),
    optionsJson: jsonb("options_json").$type<QuestionOption[]>().notNull(),
    correctOption: text("correct_option").notNull(),
    subject: text("subject").notNull(),
    explanation: text("explanation"),
    verified: boolean("verified").notNull().default(false),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`to_tsvector('simple', coalesce(${questions.questionEn}, '') || ' ' || coalesce(${questions.questionKn}, '') || ' ' || coalesce(${questions.subject}, '') || ' ' || coalesce(${questions.explanation}, ''))`
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("questions_paper_qnum_idx").on(table.paperId, table.qNumber),
    index("questions_subject_idx").on(table.subject),
    index("questions_search_idx").using("gin", table.searchVector),
  ]
);

export const attempts = pgTable(
  "attempts",
  {
    id: serial("id").primaryKey(),
    paperId: integer("paper_id")
      .notNull()
      .references(() => pyqPapers.id, { onDelete: "cascade" }),
    score: numeric("score", { precision: 7, scale: 2 }).notNull(),
    totalQuestions: integer("total_questions").notNull(),
    correctCount: integer("correct_count").notNull(),
    wrongCount: integer("wrong_count").notNull(),
    unansweredCount: integer("unanswered_count").notNull(),
    answersJson: jsonb("answers_json")
      .$type<Record<string, string | null>>()
      .notNull(),
    timeTakenSeconds: integer("time_taken_seconds").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("attempts_paper_idx").on(table.paperId)]
);

export const examsRelations = relations(exams, ({ many }) => ({
  cycles: many(examCycles),
  pyqPapers: many(pyqPapers),
}));

export const examCyclesRelations = relations(examCycles, ({ one }) => ({
  exam: one(exams, {
    fields: [examCycles.examId],
    references: [exams.id],
  }),
}));

export const pyqPapersRelations = relations(pyqPapers, ({ one, many }) => ({
  exam: one(exams, {
    fields: [pyqPapers.examId],
    references: [exams.id],
  }),
  questions: many(questions),
  attempts: many(attempts),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  paper: one(pyqPapers, {
    fields: [questions.paperId],
    references: [pyqPapers.id],
  }),
}));

export const attemptsRelations = relations(attempts, ({ one }) => ({
  paper: one(pyqPapers, {
    fields: [attempts.paperId],
    references: [pyqPapers.id],
  }),
}));
