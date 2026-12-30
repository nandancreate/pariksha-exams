export interface ScorableQuestion {
  id: number;
  qNumber: number;
  subject: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation?: string | null;
}

export interface ScoringOptions {
  marksPerQuestion?: number;
  negativeMarkingRatio: number;
}

export interface SubjectBreakdownItem {
  subject: string;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  unanswered: number;
  score: number;
  maxScore: number;
  accuracy: number;
}

export interface QuestionScoreItem {
  questionId: number;
  qNumber: number;
  subject: string;
  selectedOption: string | null;
  correctOption: "A" | "B" | "C" | "D";
  status: "correct" | "wrong" | "unanswered";
  marksAwarded: number;
  explanation: string | null;
}

export interface MockScoreResult {
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  marksPerQuestion: number;
  negativeMarkingRatio: number;
  positiveMarks: number;
  negativeMarks: number;
  score: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  subjectBreakdown: SubjectBreakdownItem[];
  questionResults: QuestionScoreItem[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function normalizeSelectedOption(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().toUpperCase();
  if (trimmed === "A" || trimmed === "B" || trimmed === "C" || trimmed === "D") {
    return trimmed;
  }
  return null;
}

export function scoreMockTest(
  questions: readonly ScorableQuestion[],
  answers: Record<string, string | null | undefined>,
  options: ScoringOptions
): MockScoreResult {
  const marksPerQuestion = options.marksPerQuestion ?? 1;
  const ratio = Number.isFinite(options.negativeMarkingRatio)
    ? Math.max(0, options.negativeMarkingRatio)
    : 0;
  const penaltyPerWrong = marksPerQuestion * ratio;

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const subjectMap = new Map<
    string,
    {
      total: number;
      attempted: number;
      correct: number;
      wrong: number;
      unanswered: number;
      rawScore: number;
    }
  >();

  const questionResults: QuestionScoreItem[] = questions.map((q) => {
    const rawAnswer =
      answers[String(q.id)] !== undefined
        ? answers[String(q.id)]
        : answers[`q${q.qNumber}`];
    const selectedOption = normalizeSelectedOption(rawAnswer);

    let status: "correct" | "wrong" | "unanswered";
    let marksAwarded = 0;

    if (!selectedOption) {
      status = "unanswered";
      unansweredCount += 1;
    } else if (selectedOption === q.correctOption) {
      status = "correct";
      correctCount += 1;
      marksAwarded = marksPerQuestion;
    } else {
      status = "wrong";
      wrongCount += 1;
      marksAwarded = -penaltyPerWrong;
    }

    const subj = subjectMap.get(q.subject) ?? {
      total: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      rawScore: 0,
    };
    subj.total += 1;
    if (status === "unanswered") {
      subj.unanswered += 1;
    } else {
      subj.attempted += 1;
      if (status === "correct") subj.correct += 1;
      if (status === "wrong") subj.wrong += 1;
    }
    subj.rawScore += marksAwarded;
    subjectMap.set(q.subject, subj);

    return {
      questionId: q.id,
      qNumber: q.qNumber,
      subject: q.subject,
      selectedOption,
      correctOption: q.correctOption,
      status,
      marksAwarded: round2(marksAwarded),
      explanation: q.explanation ?? null,
    };
  });

  const totalQuestions = questions.length;
  const attemptedCount = correctCount + wrongCount;
  const positiveMarks = round2(correctCount * marksPerQuestion);
  const negativeMarks = round2(wrongCount * penaltyPerWrong);
  const score = round2(positiveMarks - negativeMarks);
  const maxScore = round2(totalQuestions * marksPerQuestion);
  const percentage = maxScore > 0 ? round2((score / maxScore) * 100) : 0;
  const accuracy =
    attemptedCount > 0 ? round2((correctCount / attemptedCount) * 100) : 0;

  const subjectBreakdown: SubjectBreakdownItem[] = Array.from(
    subjectMap.entries()
  ).map(([subject, s]) => {
    const subjMax = round2(s.total * marksPerQuestion);
    return {
      subject,
      total: s.total,
      attempted: s.attempted,
      correct: s.correct,
      wrong: s.wrong,
      unanswered: s.unanswered,
      score: round2(s.rawScore),
      maxScore: subjMax,
      accuracy: s.attempted > 0 ? round2((s.correct / s.attempted) * 100) : 0,
    };
  });

  return {
    totalQuestions,
    attemptedCount,
    correctCount,
    wrongCount,
    unansweredCount,
    marksPerQuestion,
    negativeMarkingRatio: ratio,
    positiveMarks,
    negativeMarks,
    score,
    maxScore,
    percentage,
    accuracy,
    subjectBreakdown,
    questionResults,
  };
}
