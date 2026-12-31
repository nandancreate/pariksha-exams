import {
  attempts,
  db,
  searchExams as dbSearchExams,
  searchQuestions as dbSearchQuestions,
} from "@exams/db";
import {
  EXAM_REFERENCE_DATA,
  SEED_CYCLES,
  SEED_EXAMS,
  SEED_PAPERS,
  SEED_QUESTIONS,
} from "@exams/db/seed";
import type {
  AdminReviewCycle,
  AdminReviewQuestion,
  AdminReviewResponse,
  ExamBoard,
  ExamCycleItem,
  ExamCycleStatus,
  ExamDetailResponse,
  ExamLevel,
  ExamSearchResult,
  ExamWithCycles,
  PaperLanguage,
  PyqPaperDetail,
  PyqPaperSummary,
  PyqQuestionItem,
  PyqSubjectsResponse,
  QuestionReportItem,
  QuestionSearchResult,
  SearchCatalogResult,
  SubjectGroup,
  SubjectQuestionItem,
} from "./types";

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

interface SeedStore {
  examsList: ExamWithCycles[];
  papersList: PyqPaperSummary[];
  questionsList: PyqQuestionItem[];
  reportsList: QuestionReportItem[];
}

const globalForSeed = globalThis as unknown as {
  __examsSeedStore?: SeedStore;
};

function buildSeedCatalog(): SeedStore {
  if (globalForSeed.__examsSeedStore) {
    return globalForSeed.__examsSeedStore;
  }
  const examsList: ExamWithCycles[] = SEED_EXAMS.map((e, idx) => {
    const id = idx + 1;
    const cycles: ExamCycleItem[] = SEED_CYCLES.filter(
      (c) => c.examSlug === e.slug
    )
      .map((c, cIdx) => ({
        id: id * 100 + cIdx + 1,
        examId: id,
        year: c.year,
        status: c.status,
        notificationDate: c.notificationDate,
        applyStart: c.applyStart,
        applyEnd: c.applyEnd,
        examDate: c.examDate,
        notificationPdfUrl: c.notificationPdfUrl,
      }))
      .sort((a, b) => b.year - a.year);

    return {
      id,
      slug: e.slug,
      name: e.name,
      board: e.board,
      level: e.level,
      negativeMarkingRatio: Number(e.negativeMarkingRatio),
      officialUrl: e.officialUrl,
      cycles,
      latestCycle: cycles[0] ?? null,
    };
  });

  const examBySlug = new Map(examsList.map((e) => [e.slug, e]));
  const paperIdByKey = new Map<string, number>();

  const papersList: PyqPaperSummary[] = SEED_PAPERS.flatMap((p, idx) => {
    const exam = examBySlug.get(p.examSlug);
    if (!exam) return [];
    const id = idx + 1;
    paperIdByKey.set(p.key, id);
    const questionCount = SEED_QUESTIONS.filter(
      (q) => q.paperKey === p.key
    ).length;

    return [
      {
        id,
        examId: exam.id,
        examSlug: exam.slug,
        examName: exam.name,
        board: exam.board,
        level: exam.level,
        negativeMarkingRatio: exam.negativeMarkingRatio,
        year: p.year,
        stage: p.stage,
        shift: p.shift,
        language: p.language,
        pdfUrl: p.pdfUrl,
        answerKeyUrl: p.answerKeyUrl,
        questionCount,
      },
    ];
  });

  const questionsList: PyqQuestionItem[] = SEED_QUESTIONS.flatMap((q, idx) => {
    const paperId = paperIdByKey.get(q.paperKey);
    if (!paperId) return [];
    return [
      {
        id: idx + 1,
        paperId,
        qNumber: q.qNumber,
        questionEn: q.questionEn,
        questionKn: q.questionKn,
        options: q.optionsJson,
        correctOption: q.correctOption,
        subject: q.subject,
        explanation: q.explanation,
        verified: q.verified,
      },
    ];
  });

  const store: SeedStore = {
    examsList,
    papersList,
    questionsList,
    reportsList: [],
  };
  globalForSeed.__examsSeedStore = store;
  return store;
}

export interface ExamFilters {
  level?: ExamLevel;
  board?: ExamBoard;
  status?: ExamCycleStatus;
  q?: string;
}

function applyExamFilters(
  list: ExamWithCycles[],
  filters?: ExamFilters
): ExamWithCycles[] {
  if (!filters) return list;

  const query = filters.q?.trim().toLowerCase();
  return list.filter((exam) => {
    if (filters.level && exam.level !== filters.level) return false;
    if (filters.board && exam.board !== filters.board) return false;
    if (filters.status && exam.latestCycle?.status !== filters.status) {
      return false;
    }
    if (query) {
      const hay = `${exam.name} ${exam.slug} ${exam.board}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export async function getExams(
  filters?: ExamFilters
): Promise<ExamWithCycles[]> {
  if (!isDatabaseConfigured()) {
    const { examsList } = buildSeedCatalog();
    return applyExamFilters(examsList, filters);
  }

  const rows = await db.query.exams.findMany({
    with: {
      cycles: {
        orderBy: (tbl, { desc }) => [desc(tbl.year)],
      },
    },
    orderBy: (tbl, { asc }) => [asc(tbl.id)],
  });

  const mapped: ExamWithCycles[] = rows.map((row) => {
    const cycles: ExamCycleItem[] = row.cycles.map((c) => ({
      id: c.id,
      examId: c.examId,
      year: c.year,
      status: c.status,
      notificationDate: c.notificationDate,
      applyStart: c.applyStart,
      applyEnd: c.applyEnd,
      examDate: c.examDate,
      notificationPdfUrl: c.notificationPdfUrl,
    }));

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      board: row.board,
      level: row.level,
      negativeMarkingRatio: Number(row.negativeMarkingRatio),
      officialUrl: row.officialUrl,
      cycles,
      latestCycle: cycles[0] ?? null,
    };
  });

  return applyExamFilters(mapped, filters);
}

export async function getExamBySlug(
  slug: string
): Promise<ExamWithCycles | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  if (!isDatabaseConfigured()) {
    const { examsList } = buildSeedCatalog();
    return examsList.find((e) => e.slug === normalized) ?? null;
  }

  const row = await db.query.exams.findFirst({
    where: (tbl, { eq }) => eq(tbl.slug, normalized),
    with: {
      cycles: {
        orderBy: (tbl, { desc }) => [desc(tbl.year)],
      },
    },
  });

  if (!row) return null;

  const cycles: ExamCycleItem[] = row.cycles.map((c) => ({
    id: c.id,
    examId: c.examId,
    year: c.year,
    status: c.status,
    notificationDate: c.notificationDate,
    applyStart: c.applyStart,
    applyEnd: c.applyEnd,
    examDate: c.examDate,
    notificationPdfUrl: c.notificationPdfUrl,
  }));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    board: row.board,
    level: row.level,
    negativeMarkingRatio: Number(row.negativeMarkingRatio),
    officialUrl: row.officialUrl,
    cycles,
    latestCycle: cycles[0] ?? null,
  };
}

export async function getExamDetailBySlug(
  slug: string
): Promise<ExamDetailResponse | null> {
  const exam = await getExamBySlug(slug);
  if (!exam) return null;

  const papers = await getPyqPapers({ examSlug: exam.slug });
  const reference = EXAM_REFERENCE_DATA[exam.slug] ?? null;

  return {
    exam,
    cycles: exam.cycles,
    papers,
    reference,
  };
}

export interface PyqFilters {
  examSlug?: string;
  year?: number;
  board?: ExamBoard;
  level?: ExamLevel;
  stage?: string;
  language?: PaperLanguage;
}

function applyPyqFilters(
  papers: PyqPaperSummary[],
  filters?: PyqFilters
): PyqPaperSummary[] {
  if (!filters) return papers;

  return papers.filter((p) => {
    if (filters.examSlug && p.examSlug !== filters.examSlug) return false;
    if (filters.year && p.year !== filters.year) return false;
    if (filters.board && p.board !== filters.board) return false;
    if (filters.level && p.level !== filters.level) return false;
    if (
      filters.stage &&
      p.stage.toLowerCase() !== filters.stage.trim().toLowerCase()
    ) {
      return false;
    }
    if (filters.language && p.language !== filters.language) return false;
    return true;
  });
}

export async function getPyqPapers(
  filters?: PyqFilters
): Promise<PyqPaperSummary[]> {
  if (!isDatabaseConfigured()) {
    const { papersList } = buildSeedCatalog();
    return applyPyqFilters(papersList, filters).sort(
      (a, b) => b.year - a.year || a.examName.localeCompare(b.examName)
    );
  }

  const rows = await db.query.pyqPapers.findMany({
    with: {
      exam: true,
      questions: {
        columns: { id: true },
      },
    },
    orderBy: (tbl, { desc }) => [desc(tbl.year), desc(tbl.id)],
  });

  const mapped: PyqPaperSummary[] = rows.map((row) => ({
    id: row.id,
    examId: row.examId,
    examSlug: row.exam.slug,
    examName: row.exam.name,
    board: row.exam.board,
    level: row.exam.level,
    negativeMarkingRatio: Number(row.exam.negativeMarkingRatio),
    year: row.year,
    stage: row.stage,
    shift: row.shift,
    language: row.language,
    pdfUrl: row.pdfUrl,
    answerKeyUrl: row.answerKeyUrl,
    questionCount: row.questions.length,
  }));

  return applyPyqFilters(mapped, filters);
}

export async function getPyqPaperById(
  paperId: number
): Promise<PyqPaperDetail | null> {
  if (!Number.isInteger(paperId) || paperId <= 0) return null;

  if (!isDatabaseConfigured()) {
    const { papersList, questionsList } = buildSeedCatalog();
    const paper = papersList.find((p) => p.id === paperId);
    if (!paper) return null;

    const questions = questionsList
      .filter((q) => q.paperId === paperId)
      .sort((a, b) => a.qNumber - b.qNumber);

    return { paper, questions };
  }

  const row = await db.query.pyqPapers.findFirst({
    where: (tbl, { eq }) => eq(tbl.id, paperId),
    with: {
      exam: true,
      questions: {
        orderBy: (tbl, { asc }) => [asc(tbl.qNumber)],
      },
    },
  });

  if (!row) return null;

  const paper: PyqPaperSummary = {
    id: row.id,
    examId: row.examId,
    examSlug: row.exam.slug,
    examName: row.exam.name,
    board: row.exam.board,
    level: row.exam.level,
    negativeMarkingRatio: Number(row.exam.negativeMarkingRatio),
    year: row.year,
    stage: row.stage,
    shift: row.shift,
    language: row.language,
    pdfUrl: row.pdfUrl,
    answerKeyUrl: row.answerKeyUrl,
    questionCount: row.questions.length,
  };

  const questions: PyqQuestionItem[] = row.questions.map((q) => ({
    id: q.id,
    paperId: q.paperId,
    qNumber: q.qNumber,
    questionEn: q.questionEn,
    questionKn: q.questionKn,
    options: q.optionsJson,
    correctOption: q.correctOption as "A" | "B" | "C" | "D",
    subject: q.subject,
    explanation: q.explanation,
    verified: q.verified,
  }));

  return { paper, questions };
}

export interface SaveMockAttemptInput {
  paperId: number;
  score: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  answersJson: Record<string, string | null>;
  timeTakenSeconds: number;
}

export async function saveMockAttempt(
  input: SaveMockAttemptInput
): Promise<{ attemptId: number | null; persisted: boolean }> {
  if (!isDatabaseConfigured()) {
    return { attemptId: null, persisted: false };
  }

  const [inserted] = await db
    .insert(attempts)
    .values({
      paperId: input.paperId,
      score: input.score.toFixed(2),
      totalQuestions: input.totalQuestions,
      correctCount: input.correctCount,
      wrongCount: input.wrongCount,
      unansweredCount: input.unansweredCount,
      answersJson: input.answersJson,
      timeTakenSeconds: input.timeTakenSeconds,
    })
    .returning({ id: attempts.id });

  return {
    attemptId: inserted?.id ?? null,
    persisted: Boolean(inserted),
  };
}

export async function searchCatalog(
  query: string
): Promise<SearchCatalogResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { query: "", exams: [], papers: [], questions: [] };
  }

  const lower = trimmed.toLowerCase();

  if (!isDatabaseConfigured()) {
    const { examsList, papersList, questionsList } = buildSeedCatalog();
    const paperById = new Map(papersList.map((p) => [p.id, p]));

    const exams: ExamSearchResult[] = examsList
      .filter((e) =>
        `${e.name} ${e.slug} ${e.board}`.toLowerCase().includes(lower)
      )
      .slice(0, 10)
      .map((e) => ({
        id: e.id,
        slug: e.slug,
        name: e.name,
        board: e.board,
        level: e.level,
        officialUrl: e.officialUrl,
      }));

    const papers = papersList
      .filter((p) =>
        `${p.examName} ${p.examSlug} ${p.board} ${p.year} ${p.stage} ${p.shift ?? ""}`
          .toLowerCase()
          .includes(lower)
      )
      .slice(0, 10);

    const questions: QuestionSearchResult[] = questionsList
      .filter((q) =>
        `${q.questionEn} ${q.questionKn ?? ""} ${q.subject} ${q.explanation ?? ""}`
          .toLowerCase()
          .includes(lower)
      )
      .slice(0, 15)
      .map((q) => {
        const paper = paperById.get(q.paperId);
        return {
          id: q.id,
          paperId: q.paperId,
          qNumber: q.qNumber,
          questionEn: q.questionEn,
          questionKn: q.questionKn,
          subject: q.subject,
          correctOption: q.correctOption,
          year: paper?.year ?? 0,
          stage: paper?.stage ?? "",
          examId: paper?.examId ?? 0,
        };
      });

    return { query: trimmed, exams, papers, questions };
  }

  const [examHits, questionHits, allPapers] = await Promise.all([
    dbSearchExams(db, trimmed, 10),
    dbSearchQuestions(db, trimmed, 15),
    getPyqPapers(),
  ]);

  const papers = allPapers
    .filter((p) =>
      `${p.examName} ${p.examSlug} ${p.board} ${p.year} ${p.stage} ${p.shift ?? ""}`
        .toLowerCase()
        .includes(lower)
    )
    .slice(0, 10);

  return {
    query: trimmed,
    exams: examHits.map((e) => ({
      id: e.id,
      slug: e.slug,
      name: e.name,
      board: e.board,
      level: e.level,
      officialUrl: e.officialUrl,
    })),
    papers,
    questions: questionHits.map((q) => ({
      id: q.id,
      paperId: q.paperId,
      qNumber: q.qNumber,
      questionEn: q.questionEn,
      questionKn: q.questionKn,
      subject: q.subject,
      correctOption: q.correctOption,
      year: q.year,
      stage: q.stage,
      examId: q.examId,
    })),
  };
}

export interface UpdateAdminQuestionInput {
  id: number;
  questionEn?: string;
  questionKn?: string | null;
  correctOption?: "A" | "B" | "C" | "D";
  subject?: string;
  explanation?: string | null;
  verified?: boolean;
}

export interface UpdateAdminCycleInput {
  id: number;
  status?: ExamCycleStatus;
  notificationDate?: string | null;
  applyStart?: string | null;
  applyEnd?: string | null;
  examDate?: string | null;
  notificationPdfUrl?: string | null;
}

export async function getAdminReviewData(): Promise<AdminReviewResponse> {
  if (!isDatabaseConfigured()) {
    const { examsList, papersList, questionsList } = buildSeedCatalog();
    const paperById = new Map(papersList.map((p) => [p.id, p]));

    const unverifiedQuestions: AdminReviewQuestion[] = questionsList
      .filter((q) => !q.verified)
      .map((q) => {
        const paper = paperById.get(q.paperId);
        return {
          ...q,
          examSlug: paper?.examSlug ?? "",
          examName: paper?.examName ?? "",
          year: paper?.year ?? 0,
          stage: paper?.stage ?? "",
        };
      });

    const cycles: AdminReviewCycle[] = examsList.flatMap((exam) =>
      exam.cycles.map((c) => ({
        ...c,
        examSlug: exam.slug,
        examName: exam.name,
        board: exam.board,
        level: exam.level,
      }))
    );

    return {
      unverifiedQuestions,
      cycles,
      stats: {
        unverifiedCount: unverifiedQuestions.length,
        totalCycles: cycles.length,
      },
      source: "seed",
    };
  }

  const [questionRows, examRows] = await Promise.all([
    db.query.questions.findMany({
      where: (tbl, { eq }) => eq(tbl.verified, false),
      with: {
        paper: {
          with: {
            exam: true,
          },
        },
      },
      orderBy: (tbl, { asc }) => [asc(tbl.id)],
    }),
    db.query.exams.findMany({
      with: {
        cycles: {
          orderBy: (tbl, { desc }) => [desc(tbl.year)],
        },
      },
      orderBy: (tbl, { asc }) => [asc(tbl.id)],
    }),
  ]);

  const unverifiedQuestions: AdminReviewQuestion[] = questionRows.map((q) => ({
    id: q.id,
    paperId: q.paperId,
    qNumber: q.qNumber,
    questionEn: q.questionEn,
    questionKn: q.questionKn,
    options: q.optionsJson,
    correctOption: q.correctOption as "A" | "B" | "C" | "D",
    subject: q.subject,
    explanation: q.explanation,
    verified: q.verified,
    examSlug: q.paper.exam.slug,
    examName: q.paper.exam.name,
    year: q.paper.year,
    stage: q.paper.stage,
  }));

  const cycles: AdminReviewCycle[] = examRows.flatMap((exam) =>
    exam.cycles.map((c) => ({
      id: c.id,
      examId: c.examId,
      examSlug: exam.slug,
      examName: exam.name,
      board: exam.board,
      level: exam.level,
      year: c.year,
      status: c.status,
      notificationDate: c.notificationDate,
      applyStart: c.applyStart,
      applyEnd: c.applyEnd,
      examDate: c.examDate,
      notificationPdfUrl: c.notificationPdfUrl,
    }))
  );

  return {
    unverifiedQuestions,
    cycles,
    stats: {
      unverifiedCount: unverifiedQuestions.length,
      totalCycles: cycles.length,
    },
    source: "database",
  };
}

export async function updateAdminQuestion(
  input: UpdateAdminQuestionInput
): Promise<AdminReviewQuestion | null> {
  if (!isDatabaseConfigured()) {
    const { papersList, questionsList } = buildSeedCatalog();
    const target = questionsList.find((q) => q.id === input.id);
    if (!target) return null;

    if (input.questionEn !== undefined) target.questionEn = input.questionEn;
    if (input.questionKn !== undefined) target.questionKn = input.questionKn;
    if (input.correctOption !== undefined) {
      target.correctOption = input.correctOption;
    }
    if (input.subject !== undefined) target.subject = input.subject;
    if (input.explanation !== undefined) target.explanation = input.explanation;
    target.verified = input.verified ?? true;

    const paper = papersList.find((p) => p.id === target.paperId);
    return {
      ...target,
      examSlug: paper?.examSlug ?? "",
      examName: paper?.examName ?? "",
      year: paper?.year ?? 0,
      stage: paper?.stage ?? "",
    };
  }

  const sets: string[] = [];
  const params: unknown[] = [];

  if (input.questionEn !== undefined) {
    params.push(input.questionEn);
    sets.push(`question_en = $${params.length}`);
  }
  if (input.questionKn !== undefined) {
    params.push(input.questionKn);
    sets.push(`question_kn = $${params.length}`);
  }
  if (input.correctOption !== undefined) {
    params.push(input.correctOption);
    sets.push(`correct_option = $${params.length}`);
  }
  if (input.subject !== undefined) {
    params.push(input.subject);
    sets.push(`subject = $${params.length}`);
  }
  if (input.explanation !== undefined) {
    params.push(input.explanation);
    sets.push(`explanation = $${params.length}`);
  }
  params.push(input.verified ?? true);
  sets.push(`verified = $${params.length}`);

  params.push(input.id);
  const res = await db.$client.query(
    `UPDATE questions SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING id`,
    params
  );

  if ((res.rowCount ?? 0) === 0) return null;

  const updated = await db.query.questions.findFirst({
    where: (tbl, { eq }) => eq(tbl.id, input.id),
    with: {
      paper: {
        with: {
          exam: true,
        },
      },
    },
  });

  if (!updated) return null;

  return {
    id: updated.id,
    paperId: updated.paperId,
    qNumber: updated.qNumber,
    questionEn: updated.questionEn,
    questionKn: updated.questionKn,
    options: updated.optionsJson,
    correctOption: updated.correctOption as "A" | "B" | "C" | "D",
    subject: updated.subject,
    explanation: updated.explanation,
    verified: updated.verified,
    examSlug: updated.paper.exam.slug,
    examName: updated.paper.exam.name,
    year: updated.paper.year,
    stage: updated.paper.stage,
  };
}

export async function updateAdminCycle(
  input: UpdateAdminCycleInput
): Promise<AdminReviewCycle | null> {
  if (!isDatabaseConfigured()) {
    const { examsList } = buildSeedCatalog();
    for (const exam of examsList) {
      const target = exam.cycles.find((c) => c.id === input.id);
      if (!target) continue;

      if (input.status !== undefined) target.status = input.status;
      if (input.notificationDate !== undefined) {
        target.notificationDate = input.notificationDate;
      }
      if (input.applyStart !== undefined) target.applyStart = input.applyStart;
      if (input.applyEnd !== undefined) target.applyEnd = input.applyEnd;
      if (input.examDate !== undefined) target.examDate = input.examDate;
      if (input.notificationPdfUrl !== undefined) {
        target.notificationPdfUrl = input.notificationPdfUrl;
      }

      if (exam.latestCycle?.id === target.id) {
        exam.latestCycle = target;
      }

      return {
        ...target,
        examSlug: exam.slug,
        examName: exam.name,
        board: exam.board,
        level: exam.level,
      };
    }
    return null;
  }

  const sets: string[] = [];
  const params: unknown[] = [];

  if (input.status !== undefined) {
    params.push(input.status);
    sets.push(`status = $${params.length}::exam_cycle_status`);
  }
  if (input.notificationDate !== undefined) {
    params.push(input.notificationDate);
    sets.push(`notification_date = $${params.length}`);
  }
  if (input.applyStart !== undefined) {
    params.push(input.applyStart);
    sets.push(`apply_start = $${params.length}`);
  }
  if (input.applyEnd !== undefined) {
    params.push(input.applyEnd);
    sets.push(`apply_end = $${params.length}`);
  }
  if (input.examDate !== undefined) {
    params.push(input.examDate);
    sets.push(`exam_date = $${params.length}`);
  }
  if (input.notificationPdfUrl !== undefined) {
    params.push(input.notificationPdfUrl);
    sets.push(`notification_pdf_url = $${params.length}`);
  }

  if (sets.length > 0) {
    params.push(input.id);
    const res = await db.$client.query(
      `UPDATE exam_cycles SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING id`,
      params
    );
    if ((res.rowCount ?? 0) === 0) return null;
  }

  const updated = await db.query.examCycles.findFirst({
    where: (tbl, { eq }) => eq(tbl.id, input.id),
    with: {
      exam: true,
    },
  });

  if (!updated) return null;

  return {
    id: updated.id,
    examId: updated.examId,
    examSlug: updated.exam.slug,
    examName: updated.exam.name,
    board: updated.exam.board,
    level: updated.exam.level,
    year: updated.year,
    status: updated.status,
    notificationDate: updated.notificationDate,
    applyStart: updated.applyStart,
    applyEnd: updated.applyEnd,
    examDate: updated.examDate,
    notificationPdfUrl: updated.notificationPdfUrl,
  };
}

export async function getPyqSubjects(
  subjectFilter?: string
): Promise<PyqSubjectsResponse> {
  const normalizedFilter = subjectFilter?.trim().toLowerCase();
  let items: SubjectQuestionItem[];

  if (!isDatabaseConfigured()) {
    const { papersList, questionsList } = buildSeedCatalog();
    const paperById = new Map(papersList.map((p) => [p.id, p]));

    items = questionsList.flatMap((q) => {
      const paper = paperById.get(q.paperId);
      if (!paper) return [];
      return [
        {
          ...q,
          examSlug: paper.examSlug,
          examName: paper.examName,
          board: paper.board,
          year: paper.year,
          stage: paper.stage,
        },
      ];
    });
  } else {
    const rows = await db.query.questions.findMany({
      with: {
        paper: {
          with: {
            exam: true,
          },
        },
      },
      orderBy: (tbl, { asc }) => [asc(tbl.qNumber)],
    });

    items = rows.map((q) => ({
      id: q.id,
      paperId: q.paperId,
      qNumber: q.qNumber,
      questionEn: q.questionEn,
      questionKn: q.questionKn,
      options: q.optionsJson,
      correctOption: q.correctOption as "A" | "B" | "C" | "D",
      subject: q.subject,
      explanation: q.explanation,
      verified: q.verified,
      examSlug: q.paper.exam.slug,
      examName: q.paper.exam.name,
      board: q.paper.exam.board,
      year: q.paper.year,
      stage: q.paper.stage,
    }));
  }

  if (normalizedFilter) {
    items = items.filter(
      (item) => item.subject.toLowerCase() === normalizedFilter
    );
  }

  const groupMap = new Map<string, SubjectQuestionItem[]>();
  for (const item of items) {
    const list = groupMap.get(item.subject) ?? [];
    list.push(item);
    groupMap.set(item.subject, list);
  }

  const subjects: SubjectGroup[] = Array.from(groupMap.entries())
    .map(([subject, questions]) => ({
      subject,
      count: questions.length,
      questions: questions.sort(
        (a, b) => b.year - a.year || a.qNumber - b.qNumber
      ),
    }))
    .sort((a, b) => b.count - a.count || a.subject.localeCompare(b.subject));

  return {
    subjects,
    totalSubjects: subjects.length,
    totalQuestions: items.length,
  };
}

export async function reportQuestion(input: {
  questionId: number;
  reason: string;
}): Promise<{ ok: true; id: number; questionId: number; reason: string; createdAt: string } | null> {
  const createdAt = new Date().toISOString();

  if (!isDatabaseConfigured()) {
    const store = buildSeedCatalog();
    const exists = store.questionsList.some((q) => q.id === input.questionId);
    if (!exists) return null;

    if (!store.reportsList) {
      store.reportsList = [];
    }

    const report: QuestionReportItem = {
      id: store.reportsList.length + 1,
      questionId: input.questionId,
      reason: input.reason,
      createdAt,
    };
    if (store.reportsList.length >= 500) {
      store.reportsList.shift();
    }
    store.reportsList.push(report);

    return {
      ok: true,
      ...report,
    };
  }

  const res = await db.$client.query(
    "UPDATE questions SET verified = false WHERE id = $1 RETURNING id",
    [input.questionId]
  );
  if ((res.rowCount ?? 0) === 0) return null;

  return {
    ok: true,
    id: input.questionId,
    questionId: input.questionId,
    reason: input.reason,
    createdAt,
  };
}
