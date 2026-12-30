import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  attempts,
  examBoardEnum,
  examCycleStatusEnum,
  examCycles,
  examLevelEnum,
  exams,
  paperLanguageEnum,
  pyqPapers,
  questions,
} from "@exams/db/schema";
import {
  SEED_CYCLES,
  SEED_EXAMS,
  SEED_PAPERS,
  SEED_QUESTIONS,
} from "@exams/db/seed";

describe("packages/db Drizzle schema & migration", () => {
  it("exports all core tables and enums", () => {
    expect(exams).toBeDefined();
    expect(examCycles).toBeDefined();
    expect(pyqPapers).toBeDefined();
    expect(questions).toBeDefined();
    expect(attempts).toBeDefined();

    expect(examBoardEnum.enumValues).toEqual([
      "KPSC",
      "KEA",
      "KSP",
      "UPSC",
      "SSC",
      "IBPS",
      "RRB",
    ]);
    expect(examLevelEnum.enumValues).toEqual(["STATE_KA", "CENTRAL"]);
    expect(examCycleStatusEnum.enumValues).toContain("Application Open");
    expect(paperLanguageEnum.enumValues).toEqual(["en", "kn", "bilingual"]);
  });

  it("includes generated SQL migration with tsvector GIN indexes", () => {
    const drizzleDir = path.resolve(__dirname, "../../packages/db/drizzle");
    const sqlFiles = fs
      .readdirSync(drizzleDir)
      .filter((file) => file.endsWith(".sql"));

    expect(sqlFiles.length).toBeGreaterThan(0);

    const sqlContent = fs.readFileSync(
      path.join(drizzleDir, sqlFiles[0]),
      "utf8"
    );
    expect(sqlContent).toContain('CREATE TABLE "exams"');
    expect(sqlContent).toContain('CREATE TABLE "exam_cycles"');
    expect(sqlContent).toContain('CREATE TABLE "pyq_papers"');
    expect(sqlContent).toContain('CREATE TABLE "questions"');
    expect(sqlContent).toContain('CREATE TABLE "attempts"');
    expect(sqlContent).toContain("tsvector");
    expect(sqlContent).toContain("USING gin");
  });
});

describe("packages/db seed data integrity", () => {
  it("contains both Karnataka State and Central exams with unique slugs", () => {
    const kaExams = SEED_EXAMS.filter((e) => e.level === "STATE_KA");
    const centralExams = SEED_EXAMS.filter((e) => e.level === "CENTRAL");

    expect(kaExams.length).toBeGreaterThanOrEqual(5);
    expect(centralExams.length).toBeGreaterThanOrEqual(5);

    const slugs = SEED_EXAMS.map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("links all seed cycles and papers to valid exam slugs", () => {
    const validSlugs = new Set(SEED_EXAMS.map((e) => e.slug));

    for (const cycle of SEED_CYCLES) {
      expect(validSlugs.has(cycle.examSlug)).toBe(true);
      expect(cycle.year).toBeGreaterThanOrEqual(2020);
    }

    for (const paper of SEED_PAPERS) {
      expect(validSlugs.has(paper.examSlug)).toBe(true);
      expect(paper.year).toBeGreaterThanOrEqual(2015);
    }
  });

  it("links all seed questions to valid papers and includes bilingual EN+KN sample", () => {
    const validPaperKeys = new Set(SEED_PAPERS.map((p) => p.key));
    expect(SEED_QUESTIONS.length).toBeGreaterThan(0);

    let hasBilingual = false;
    let hasUnverified = false;
    for (const q of SEED_QUESTIONS) {
      expect(validPaperKeys.has(q.paperKey)).toBe(true);
      expect(q.optionsJson).toHaveLength(4);
      expect(["A", "B", "C", "D"]).toContain(q.correctOption);
      expect(q.questionEn.trim().length).toBeGreaterThan(0);
      if (q.questionKn && /[\u0C80-\u0CFF]/.test(q.questionKn)) {
        hasBilingual = true;
      }
      if (q.verified === false) {
        hasUnverified = true;
      }
    }

    expect(hasBilingual).toBe(true);
    expect(hasUnverified).toBe(true);
  });
});
