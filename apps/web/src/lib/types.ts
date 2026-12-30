import type {
  ExamBoard,
  ExamCycleStatus,
  ExamLevel,
  PaperLanguage,
  QuestionOption,
} from "@exams/db/schema";
import type {
  ExamCutoffRow,
  ExamPatternInfo,
  ExamPatternStage,
  ExamReferenceData,
  ExamSyllabusSection,
} from "@exams/db/seed";

export type {
  ExamBoard,
  ExamCycleStatus,
  ExamLevel,
  PaperLanguage,
  QuestionOption,
  ExamCutoffRow,
  ExamPatternInfo,
  ExamPatternStage,
  ExamReferenceData,
  ExamSyllabusSection,
};

export interface ExamCycleItem {
  id: number;
  examId: number;
  year: number;
  status: ExamCycleStatus;
  notificationDate: string | null;
  applyStart: string | null;
  applyEnd: string | null;
  examDate: string | null;
  notificationPdfUrl: string | null;
}

export interface ExamWithCycles {
  id: number;
  slug: string;
  name: string;
  board: ExamBoard;
  level: ExamLevel;
  negativeMarkingRatio: number;
  officialUrl: string;
  cycles: ExamCycleItem[];
  latestCycle: ExamCycleItem | null;
}

export interface PyqPaperSummary {
  id: number;
  examId: number;
  examSlug: string;
  examName: string;
  board: ExamBoard;
  level: ExamLevel;
  negativeMarkingRatio: number;
  year: number;
  stage: string;
  shift: string | null;
  language: PaperLanguage;
  pdfUrl: string | null;
  answerKeyUrl: string | null;
  questionCount: number;
}

export interface PyqQuestionItem {
  id: number;
  paperId: number;
  qNumber: number;
  questionEn: string;
  questionKn: string | null;
  options: QuestionOption[];
  correctOption: "A" | "B" | "C" | "D";
  subject: string;
  explanation: string | null;
  verified: boolean;
}

export interface PyqPaperDetail {
  paper: PyqPaperSummary;
  questions: PyqQuestionItem[];
}

export interface ExamSearchResult {
  id: number;
  slug: string;
  name: string;
  board: ExamBoard;
  level: ExamLevel;
  officialUrl: string;
}

export interface QuestionSearchResult {
  id: number;
  paperId: number;
  qNumber: number;
  questionEn: string;
  questionKn: string | null;
  subject: string;
  correctOption: string;
  year: number;
  stage: string;
  examId: number;
}

export interface SearchCatalogResult {
  query: string;
  exams: ExamSearchResult[];
  papers: PyqPaperSummary[];
  questions: QuestionSearchResult[];
}

export interface AdminReviewQuestion extends PyqQuestionItem {
  examSlug: string;
  examName: string;
  year: number;
  stage: string;
}

export interface AdminReviewCycle extends ExamCycleItem {
  examSlug: string;
  examName: string;
  board: ExamBoard;
  level: ExamLevel;
}

export interface AdminReviewResponse {
  unverifiedQuestions: AdminReviewQuestion[];
  cycles: AdminReviewCycle[];
  stats: {
    unverifiedCount: number;
    totalCycles: number;
  };
  source: "database" | "seed";
}

export interface ExamDetailResponse {
  exam: ExamWithCycles;
  cycles: ExamCycleItem[];
  papers: PyqPaperSummary[];
  reference: ExamReferenceData | null;
}

export interface SubjectQuestionItem extends PyqQuestionItem {
  examSlug: string;
  examName: string;
  board: ExamBoard;
  year: number;
  stage: string;
}

export interface SubjectGroup {
  subject: string;
  count: number;
  questions: SubjectQuestionItem[];
}

export interface PyqSubjectsResponse {
  subjects: SubjectGroup[];
  totalSubjects: number;
  totalQuestions: number;
}

export interface QuestionReportItem {
  id: number;
  questionId: number;
  reason: string;
  createdAt: string;
}

