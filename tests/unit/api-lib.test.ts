import { describe, expect, it } from "vitest";
import { checkEligibility } from "../../apps/web/src/lib/eligibility";
import { generateExamIcs } from "../../apps/web/src/lib/ics";
import {
  scoreMockTest,
  type ScorableQuestion,
} from "../../apps/web/src/lib/scoring";
import type { ExamWithCycles } from "../../apps/web/src/lib/types";

describe("scoreMockTest", () => {
  const sampleQuestions: ScorableQuestion[] = [
    { id: 1, qNumber: 1, subject: "Polity", correctOption: "A" },
    { id: 2, qNumber: 2, subject: "Polity", correctOption: "B" },
    { id: 3, qNumber: 3, subject: "History", correctOption: "C" },
    { id: 4, qNumber: 4, subject: "Geography", correctOption: "D" },
  ];

  it("applies -1/3 negative marking for UPSC/KPSC KAS and computes subject breakdown", () => {
    const result = scoreMockTest(
      sampleQuestions,
      { "1": "A", "2": "C", "3": "C", "4": null },
      { marksPerQuestion: 2, negativeMarkingRatio: 1 / 3 }
    );

    expect(result.totalQuestions).toBe(4);
    expect(result.attemptedCount).toBe(3);
    expect(result.correctCount).toBe(2);
    expect(result.wrongCount).toBe(1);
    expect(result.unansweredCount).toBe(1);
    expect(result.positiveMarks).toBe(4);
    expect(result.negativeMarks).toBe(0.67);
    expect(result.score).toBe(3.33);
    expect(result.maxScore).toBe(8);
    expect(result.accuracy).toBe(66.67);

    const polity = result.subjectBreakdown.find((s) => s.subject === "Polity");
    expect(polity?.correct).toBe(1);
    expect(polity?.wrong).toBe(1);
    expect(polity?.accuracy).toBe(50);
  });

  it("applies -1/4 negative marking for SSC/KEA and handles q-number fallback keys", () => {
    const result = scoreMockTest(
      sampleQuestions,
      { q1: "a", q2: "b", q3: "d" },
      { marksPerQuestion: 1, negativeMarkingRatio: 0.25 }
    );

    expect(result.correctCount).toBe(2);
    expect(result.wrongCount).toBe(1);
    expect(result.unansweredCount).toBe(1);
    expect(result.score).toBe(1.75);
  });
});

describe("checkEligibility", () => {
  it("applies Karnataka 2A 3-year relaxation for KPSC KAS", () => {
    // Born 1989-01-01 -> 37 years old on 2026-03-25 cutoff; baseMaxAge=35 + 3 (2A) = 38
    const [res] = checkEligibility({
      examSlug: "kpsc-kas",
      category: "2A",
      dateOfBirth: "1989-01-01",
      education: "GRADUATE",
      isRuralOrKannadaMedium: true,
    });

    expect(res.eligible).toBe(true);
    expect(res.categoryRelaxationYears).toBe(3);
    expect(res.effectiveMaxAge).toBe(38);
    expect(res.reasons.some((r) => r.includes("Kannada Medium"))).toBe(true);
  });

  it("rejects mismatched jurisdiction category (GM for Central UPSC CSE)", () => {
    const [res] = checkEligibility({
      examSlug: "upsc-cse",
      category: "GM",
      dateOfBirth: "2000-01-01",
      education: "GRADUATE",
    });

    expect(res.categoryValidForJurisdiction).toBe(false);
    expect(res.eligible).toBe(false);
  });

  it("enforces no category relaxation on UPSC CDS", () => {
    const [res] = checkEligibility({
      examSlug: "upsc-cds",
      category: "SC",
      dateOfBirth: "2000-01-01",
      education: "GRADUATE",
      isPwd: true,
    });

    expect(res.categoryRelaxationYears).toBe(0);
    expect(res.additionalRelaxationYears).toBe(0);
    expect(res.effectiveMaxAge).toBe(res.baseMaxAge);
    expect(res.eligible).toBe(false);
  });
});

describe("generateExamIcs", () => {
  it("produces valid RFC 5545 VCALENDAR with apply-end and exam-date VEVENTs", () => {
    const exam: ExamWithCycles = {
      id: 1,
      slug: "kpsc-kas",
      name: "KPSC Gazetted Probationers (KAS)",
      board: "KPSC",
      level: "STATE_KA",
      negativeMarkingRatio: "0.3333",
      officialUrl: "https://kpsc.kar.nic.in",
      cycles: [
        {
          id: 10,
          examId: 1,
          year: 2026,
          status: "Application Open",
          notificationDate: "2026-02-15",
          applyStart: "2026-02-20",
          applyEnd: "2026-03-25",
          examDate: "2026-06-14",
          notificationPdfUrl: "https://kpsc.kar.nic.in/kas2026.pdf",
        },
      ],
    };

    const { content, eventCount } = generateExamIcs(
      exam,
      new Date("2026-03-01T10:00:00Z")
    );

    expect(eventCount).toBe(2);
    expect(content).toContain("BEGIN:VCALENDAR\r\n");
    expect(content).toContain("END:VCALENDAR\r\n");
    expect(content).toContain("DTSTART;VALUE=DATE:20260325\r\n");
    expect(content).toContain("DTSTART;VALUE=DATE:20260614\r\n");
    expect(content).toContain("Application Deadline");
    expect(content).toContain("Exam Date");
  });

  it("strips CR and LF from event.url to prevent ICS CRLF injection", () => {
    const exam: ExamWithCycles = {
      id: 2,
      slug: "kpsc-fda",
      name: "KPSC FDA",
      board: "KPSC",
      level: "STATE_KA",
      negativeMarkingRatio: "0.2500",
      officialUrl: "https://kpsc.kar.nic.in",
      cycles: [
        {
          id: 20,
          examId: 2,
          year: 2026,
          status: "Application Open",
          notificationDate: "2026-02-01",
          applyStart: "2026-02-05",
          applyEnd: "2026-03-10",
          examDate: null,
          notificationPdfUrl:
            "https://kpsc.kar.nic.in/fda.pdf\r\nSUMMARY:INJECTED",
        },
      ],
    };

    const { content } = generateExamIcs(exam, new Date("2026-03-01T10:00:00Z"));
    expect(content).not.toContain("\r\nSUMMARY:INJECTED");
    expect(content).toContain(
      "URL:https://kpsc.kar.nic.in/fda.pdfSUMMARY:INJECTED"
    );
  });
});
