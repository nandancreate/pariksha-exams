CREATE TYPE "public"."exam_board" AS ENUM('KPSC', 'KEA', 'KSP', 'UPSC', 'SSC', 'IBPS', 'RRB');--> statement-breakpoint
CREATE TYPE "public"."exam_cycle_status" AS ENUM('Upcoming', 'Notification Out', 'Application Open', 'Admit Card', 'Exam Date', 'Answer Key', 'Result', 'Closed');--> statement-breakpoint
CREATE TYPE "public"."exam_level" AS ENUM('STATE_KA', 'CENTRAL');--> statement-breakpoint
CREATE TYPE "public"."paper_language" AS ENUM('en', 'kn', 'bilingual');--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"paper_id" integer NOT NULL,
	"score" numeric(7, 2) NOT NULL,
	"total_questions" integer NOT NULL,
	"correct_count" integer NOT NULL,
	"wrong_count" integer NOT NULL,
	"unanswered_count" integer NOT NULL,
	"answers_json" jsonb NOT NULL,
	"time_taken_seconds" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exam_cycles" (
	"id" serial PRIMARY KEY NOT NULL,
	"exam_id" integer NOT NULL,
	"year" integer NOT NULL,
	"status" "exam_cycle_status" DEFAULT 'Upcoming' NOT NULL,
	"notification_date" date,
	"apply_start" date,
	"apply_end" date,
	"exam_date" date,
	"notification_pdf_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exams" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"board" "exam_board" NOT NULL,
	"level" "exam_level" NOT NULL,
	"negative_marking_ratio" numeric(6, 4) DEFAULT '0.2500' NOT NULL,
	"official_url" text NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('english', coalesce("exams"."name", '') || ' ' || coalesce("exams"."board"::text, '') || ' ' || coalesce("exams"."slug", ''))) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pyq_papers" (
	"id" serial PRIMARY KEY NOT NULL,
	"exam_id" integer NOT NULL,
	"year" integer NOT NULL,
	"stage" text NOT NULL,
	"shift" text,
	"language" "paper_language" DEFAULT 'en' NOT NULL,
	"pdf_url" text,
	"answer_key_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"paper_id" integer NOT NULL,
	"q_number" integer NOT NULL,
	"question_en" text NOT NULL,
	"question_kn" text,
	"options_json" jsonb NOT NULL,
	"correct_option" text NOT NULL,
	"subject" text NOT NULL,
	"explanation" text,
	"verified" boolean DEFAULT false NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', coalesce("questions"."question_en", '') || ' ' || coalesce("questions"."question_kn", '') || ' ' || coalesce("questions"."subject", '') || ' ' || coalesce("questions"."explanation", ''))) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_paper_id_pyq_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."pyq_papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_cycles" ADD CONSTRAINT "exam_cycles_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pyq_papers" ADD CONSTRAINT "pyq_papers_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_paper_id_pyq_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."pyq_papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_paper_idx" ON "attempts" USING btree ("paper_id");--> statement-breakpoint
CREATE UNIQUE INDEX "exam_cycles_exam_year_idx" ON "exam_cycles" USING btree ("exam_id","year");--> statement-breakpoint
CREATE INDEX "exam_cycles_status_idx" ON "exam_cycles" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "exams_slug_idx" ON "exams" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "exams_board_level_idx" ON "exams" USING btree ("board","level");--> statement-breakpoint
CREATE INDEX "exams_search_idx" ON "exams" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "pyq_papers_exam_year_idx" ON "pyq_papers" USING btree ("exam_id","year");--> statement-breakpoint
CREATE UNIQUE INDEX "questions_paper_qnum_idx" ON "questions" USING btree ("paper_id","q_number");--> statement-breakpoint
CREATE INDEX "questions_subject_idx" ON "questions" USING btree ("subject");--> statement-breakpoint
CREATE INDEX "questions_search_idx" ON "questions" USING gin ("search_vector");