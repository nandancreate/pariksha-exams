import { pathToFileURL } from "node:url";
import type { DbClient } from "./search.js";
import {
  examCycles,
  exams,
  pyqPapers,
  questions,
  type ExamBoard,
  type ExamCycleStatus,
  type ExamLevel,
  type PaperLanguage,
  type QuestionOption,
} from "./schema.js";

export interface SeedExam {
  slug: string;
  name: string;
  board: ExamBoard;
  level: ExamLevel;
  negativeMarkingRatio: string;
  officialUrl: string;
}

export interface SeedCycle {
  examSlug: string;
  year: number;
  status: ExamCycleStatus;
  notificationDate: string | null;
  applyStart: string | null;
  applyEnd: string | null;
  examDate: string | null;
  notificationPdfUrl: string | null;
}

export interface SeedPaper {
  key: string;
  examSlug: string;
  year: number;
  stage: string;
  shift: string | null;
  language: PaperLanguage;
  pdfUrl: string | null;
  answerKeyUrl: string | null;
}

export interface SeedQuestion {
  paperKey: string;
  qNumber: number;
  questionEn: string;
  questionKn: string | null;
  optionsJson: QuestionOption[];
  correctOption: "A" | "B" | "C" | "D";
  subject: string;
  explanation: string | null;
  verified: boolean;
}

export const SEED_EXAMS: SeedExam[] = [
  // Karnataka State Exams
  {
    slug: "kpsc-kas",
    name: "KPSC Gazetted Probationers (KAS)",
    board: "KPSC",
    level: "STATE_KA",
    negativeMarkingRatio: "0.3333",
    officialUrl: "https://kpsc.kar.nic.in",
  },
  {
    slug: "kpsc-fda",
    name: "KPSC First Division Assistant (FDA)",
    board: "KPSC",
    level: "STATE_KA",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://kpsc.kar.nic.in",
  },
  {
    slug: "kpsc-sda",
    name: "KPSC Second Division Assistant (SDA)",
    board: "KPSC",
    level: "STATE_KA",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://kpsc.kar.nic.in",
  },
  {
    slug: "kea-pdo",
    name: "KEA Panchayat Development Officer (PDO)",
    board: "KEA",
    level: "STATE_KA",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://cetonline.karnataka.gov.in/kea/",
  },
  {
    slug: "kea-va",
    name: "KEA Village Accountant (VA)",
    board: "KEA",
    level: "STATE_KA",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://cetonline.karnataka.gov.in/kea/",
  },
  {
    slug: "ksp-psi",
    name: "KSP Police Sub-Inspector (PSI)",
    board: "KSP",
    level: "STATE_KA",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://ksp.karnataka.gov.in",
  },
  {
    slug: "ksp-pc",
    name: "KSP Police Constable (PC)",
    board: "KSP",
    level: "STATE_KA",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://ksp.karnataka.gov.in",
  },
  // Central Government Exams
  {
    slug: "upsc-cse",
    name: "UPSC Civil Services Examination (CSE)",
    board: "UPSC",
    level: "CENTRAL",
    negativeMarkingRatio: "0.3333",
    officialUrl: "https://upsc.gov.in",
  },
  {
    slug: "upsc-cds",
    name: "UPSC Combined Defence Services (CDS)",
    board: "UPSC",
    level: "CENTRAL",
    negativeMarkingRatio: "0.3333",
    officialUrl: "https://upsc.gov.in",
  },
  {
    slug: "ssc-cgl",
    name: "SSC Combined Graduate Level (CGL)",
    board: "SSC",
    level: "CENTRAL",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://ssc.gov.in",
  },
  {
    slug: "ssc-chsl",
    name: "SSC Combined Higher Secondary Level (CHSL)",
    board: "SSC",
    level: "CENTRAL",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://ssc.gov.in",
  },
  {
    slug: "ibps-po",
    name: "IBPS Probationary Officer (PO / MT)",
    board: "IBPS",
    level: "CENTRAL",
    negativeMarkingRatio: "0.2500",
    officialUrl: "https://ibps.in",
  },
  {
    slug: "rrb-ntpc",
    name: "RRB Non-Technical Popular Categories (NTPC)",
    board: "RRB",
    level: "CENTRAL",
    negativeMarkingRatio: "0.3333",
    officialUrl: "https://rrbcdg.gov.in",
  },
];

export const SEED_CYCLES: SeedCycle[] = [
  {
    examSlug: "kpsc-kas",
    year: 2026,
    status: "Application Open",
    notificationDate: "2026-02-15",
    applyStart: "2026-02-20",
    applyEnd: "2026-03-25",
    examDate: "2026-07-12",
    notificationPdfUrl: "https://kpsc.kar.nic.in/kas_2026_notification.pdf",
  },
  {
    examSlug: "kpsc-fda",
    year: 2026,
    status: "Upcoming",
    notificationDate: null,
    applyStart: null,
    applyEnd: null,
    examDate: null,
    notificationPdfUrl: null,
  },
  {
    examSlug: "kpsc-sda",
    year: 2026,
    status: "Upcoming",
    notificationDate: null,
    applyStart: null,
    applyEnd: null,
    examDate: null,
    notificationPdfUrl: null,
  },
  {
    examSlug: "kea-pdo",
    year: 2026,
    status: "Notification Out",
    notificationDate: "2026-03-01",
    applyStart: "2026-03-10",
    applyEnd: "2026-04-10",
    examDate: "2026-08-09",
    notificationPdfUrl: "https://cetonline.karnataka.gov.in/kea/pdo_2026.pdf",
  },
  {
    examSlug: "kea-va",
    year: 2025,
    status: "Result",
    notificationDate: "2025-03-04",
    applyStart: "2025-03-04",
    applyEnd: "2025-04-03",
    examDate: "2025-10-27",
    notificationPdfUrl: "https://cetonline.karnataka.gov.in/kea/va_2025.pdf",
  },
  {
    examSlug: "ksp-psi",
    year: 2026,
    status: "Admit Card",
    notificationDate: "2026-01-10",
    applyStart: "2026-01-15",
    applyEnd: "2026-02-15",
    examDate: "2026-05-18",
    notificationPdfUrl: "https://ksp.karnataka.gov.in/psi_2026.pdf",
  },
  {
    examSlug: "upsc-cse",
    year: 2026,
    status: "Application Open",
    notificationDate: "2026-01-22",
    applyStart: "2026-01-22",
    applyEnd: "2026-02-11",
    examDate: "2026-05-24",
    notificationPdfUrl: "https://upsc.gov.in/cse_2026_notification.pdf",
  },
  {
    examSlug: "upsc-cds",
    year: 2026,
    status: "Exam Date",
    notificationDate: "2025-12-10",
    applyStart: "2025-12-10",
    applyEnd: "2025-12-31",
    examDate: "2026-04-12",
    notificationPdfUrl: "https://upsc.gov.in/cds_1_2026.pdf",
  },
  {
    examSlug: "ssc-cgl",
    year: 2026,
    status: "Notification Out",
    notificationDate: "2026-03-15",
    applyStart: "2026-03-18",
    applyEnd: "2026-04-18",
    examDate: "2026-07-20",
    notificationPdfUrl: "https://ssc.gov.in/cgl_2026_notice.pdf",
  },
  {
    examSlug: "ssc-chsl",
    year: 2026,
    status: "Upcoming",
    notificationDate: null,
    applyStart: null,
    applyEnd: null,
    examDate: null,
    notificationPdfUrl: null,
  },
  {
    examSlug: "ibps-po",
    year: 2026,
    status: "Upcoming",
    notificationDate: null,
    applyStart: null,
    applyEnd: null,
    examDate: "2026-10-17",
    notificationPdfUrl: null,
  },
  {
    examSlug: "rrb-ntpc",
    year: 2025,
    status: "Answer Key",
    notificationDate: "2025-09-14",
    applyStart: "2025-09-14",
    applyEnd: "2025-10-13",
    examDate: "2026-01-19",
    notificationPdfUrl: "https://rrbcdg.gov.in/ntpc_2025_cen.pdf",
  },
];

export const SEED_PAPERS: SeedPaper[] = [
  {
    key: "kpsc-kas-2024-prelims-gs1",
    examSlug: "kpsc-kas",
    year: 2024,
    stage: "Prelims",
    shift: "Paper-I (GS)",
    language: "bilingual",
    pdfUrl: "https://kpsc.kar.nic.in/pyq/kas_2024_gs1.pdf",
    answerKeyUrl: "https://kpsc.kar.nic.in/pyq/kas_2024_gs1_key.pdf",
  },
  {
    key: "kpsc-kas-2021-prelims-gs1",
    examSlug: "kpsc-kas",
    year: 2021,
    stage: "Prelims",
    shift: "Paper-I (GS)",
    language: "bilingual",
    pdfUrl: "https://kpsc.kar.nic.in/pyq/kas_2021_gs1.pdf",
    answerKeyUrl: "https://kpsc.kar.nic.in/pyq/kas_2021_gs1_key.pdf",
  },
  {
    key: "kea-pdo-2024-gs",
    examSlug: "kea-pdo",
    year: 2024,
    stage: "Written",
    shift: "Paper-I",
    language: "bilingual",
    pdfUrl: "https://cetonline.karnataka.gov.in/kea/pyq/pdo_2024_p1.pdf",
    answerKeyUrl:
      "https://cetonline.karnataka.gov.in/kea/pyq/pdo_2024_p1_key.pdf",
  },
  {
    key: "ksp-psi-2023-paper2",
    examSlug: "ksp-psi",
    year: 2023,
    stage: "Written",
    shift: "Paper-II (GS)",
    language: "bilingual",
    pdfUrl: "https://ksp.karnataka.gov.in/pyq/psi_2023_p2.pdf",
    answerKeyUrl: "https://ksp.karnataka.gov.in/pyq/psi_2023_p2_key.pdf",
  },
  {
    key: "upsc-cse-2024-prelims-gs1",
    examSlug: "upsc-cse",
    year: 2024,
    stage: "Prelims",
    shift: "GS Paper-I",
    language: "en",
    pdfUrl: "https://upsc.gov.in/sites/default/files/QP-CSP-24-GS-I.pdf",
    answerKeyUrl: "https://upsc.gov.in/sites/default/files/AK-CSP-24-GS-I.pdf",
  },
  {
    key: "upsc-cse-2023-prelims-gs1",
    examSlug: "upsc-cse",
    year: 2023,
    stage: "Prelims",
    shift: "GS Paper-I",
    language: "en",
    pdfUrl: "https://upsc.gov.in/sites/default/files/QP-CSP-23-GS-I.pdf",
    answerKeyUrl: "https://upsc.gov.in/sites/default/files/AK-CSP-23-GS-I.pdf",
  },
  {
    key: "ssc-cgl-2024-tier1-s1",
    examSlug: "ssc-cgl",
    year: 2024,
    stage: "Tier-1",
    shift: "Shift 1 (09 Sep)",
    language: "en",
    pdfUrl: "https://ssc.gov.in/pyq/cgl_2024_tier1_s1.pdf",
    answerKeyUrl: "https://ssc.gov.in/pyq/cgl_2024_tier1_s1_key.pdf",
  },
  {
    key: "ssc-cgl-2022-tier1-s1",
    examSlug: "ssc-cgl",
    year: 2022,
    stage: "Tier-1",
    shift: "Shift 1 (01 Dec)",
    language: "en",
    pdfUrl: "https://ssc.gov.in/pyq/cgl_2022_tier1_s1.pdf",
    answerKeyUrl: "https://ssc.gov.in/pyq/cgl_2022_tier1_s1_key.pdf",
  },
  {
    key: "ibps-po-2025-prelims-s1",
    examSlug: "ibps-po",
    year: 2025,
    stage: "Prelims",
    shift: "Shift 1",
    language: "en",
    pdfUrl: "https://ibps.in/pyq/po_2025_prelims_s1.pdf",
    answerKeyUrl: null,
  },
  {
    key: "rrb-ntpc-2022-cbt1",
    examSlug: "rrb-ntpc",
    year: 2022,
    stage: "CBT-1",
    shift: "Shift 2",
    language: "en",
    pdfUrl: "https://rrbcdg.gov.in/pyq/ntpc_2022_cbt1.pdf",
    answerKeyUrl: "https://rrbcdg.gov.in/pyq/ntpc_2022_cbt1_key.pdf",
  },
];

export const SEED_QUESTIONS: SeedQuestion[] = [
  // Bilingual EN + KN samples (KPSC KAS 2024)
  {
    paperKey: "kpsc-kas-2024-prelims-gs1",
    qNumber: 1,
    questionEn:
      "Which river basin in Karnataka is associated with the Mekedatu Balancing Reservoir Project?",
    questionKn:
      "ಕರ್ನಾಟಕದ ಯಾವ ನದಿ ಜಲಾನಯನ ಪ್ರದೇಶವು ಮೇಕೆದಾಟು ಸಮತೋಲನ ಜಲಾಶಯ ಯೋಜನೆಗೆ ಸಂಬಂಧಿಸಿದೆ?",
    optionsJson: [
      { key: "A", text_en: "Krishna", text_kn: "ಕೃಷ್ಣಾ" },
      { key: "B", text_en: "Cauvery", text_kn: "ಕಾವೇರಿ" },
      { key: "C", text_en: "Tungabhadra", text_kn: "ತುಂಗಭದ್ರಾ" },
      { key: "D", text_en: "Sharavathi", text_kn: "ಶರಾವತಿ" },
    ],
    correctOption: "B",
    subject: "Karnataka Geography",
    explanation:
      "Mekedatu is located on the Cauvery river near the confluence with the Arkavathi river in Ramanagara district.",
    verified: true,
  },
  {
    paperKey: "kpsc-kas-2024-prelims-gs1",
    qNumber: 2,
    questionEn:
      "Who among the following established the 'Anubhava Mantapa' in 12th-century Karnataka?",
    questionKn:
      "12ನೇ ಶತಮಾನದ ಕರ್ನಾಟಕದಲ್ಲಿ 'ಅನುಭವ ಮಂಟಪ'ವನ್ನು ಸ್ಥಾಪಿಸಿದವರು ಯಾರು?",
    optionsJson: [
      { key: "A", text_en: "Basavanna", text_kn: "ಬಸವಣ್ಣ" },
      { key: "B", text_en: "Madhvacharya", text_kn: "ಮಧ್ವಾಚಾರ್ಯರು" },
      { key: "C", text_en: "Purandaradasa", text_kn: "ಪುರಂದರದಾಸರು" },
      { key: "D", text_en: "Kanakadasa", text_kn: "ಕನಕದಾಸರು" },
    ],
    correctOption: "A",
    subject: "Karnataka History",
    explanation:
      "Basavanna founded the Anubhava Mantapa at Basavakalyan (Bidar district) as an academy of mystics and social reformers.",
    verified: true,
  },
  // Bilingual EN + KN sample (KEA PDO 2024)
  {
    paperKey: "kea-pdo-2024-gs",
    qNumber: 1,
    questionEn:
      "Which Constitutional Amendment Act granted constitutional status to Panchayati Raj Institutions in India?",
    questionKn:
      "ಭಾರತದಲ್ಲಿ ಪಂಚಾಯತ್ ರಾಜ್ ಸಂಸ್ಥೆಗಳಿಗೆ ಸಾಂವಿಧಾನಿಕ ಸ್ಥಾನಮಾನವನ್ನು ನೀಡಿದ ಸಂವಿಧಾನ ತಿದ್ದುಪಡಿ ಕಾಯ್ದೆ ಯಾವುದು?",
    optionsJson: [
      { key: "A", text_en: "42nd Amendment Act", text_kn: "42ನೇ ತಿದ್ದುಪಡಿ ಕಾಯ್ದೆ" },
      { key: "B", text_en: "73rd Amendment Act", text_kn: "73ನೇ ತಿದ್ದುಪಡಿ ಕಾಯ್ದೆ" },
      { key: "C", text_en: "74th Amendment Act", text_kn: "74ನೇ ತಿದ್ದುಪಡಿ ಕಾಯ್ದೆ" },
      { key: "D", text_en: "86th Amendment Act", text_kn: "86ನೇ ತಿದ್ದುಪಡಿ ಕಾಯ್ದೆ" },
    ],
    correctOption: "B",
    subject: "Polity & Rural Development",
    explanation:
      "The 73rd Constitutional Amendment Act, 1992 added Part IX and the Eleventh Schedule to the Constitution of India.",
    verified: true,
  },
  // UPSC CSE 2024 Prelims
  {
    paperKey: "upsc-cse-2024-prelims-gs1",
    qNumber: 1,
    questionEn:
      "Which Article of the Constitution of India safeguards one's right to marry the person of one's choice?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "Article 19" },
      { key: "B", text_en: "Article 21" },
      { key: "C", text_en: "Article 25" },
      { key: "D", text_en: "Article 29" },
    ],
    correctOption: "B",
    subject: "Indian Polity",
    explanation:
      "In Shafin Jahan v. Asokan K.M. (2018), the Supreme Court held that the right to marry a person of one's choice is integral to Article 21.",
    verified: true,
  },
  {
    paperKey: "upsc-cse-2024-prelims-gs1",
    qNumber: 2,
    questionEn:
      "With reference to the Indian economy, 'Collateral Borrowing and Lending Obligations (CBLO)' are instruments of which market?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "Money Market" },
      { key: "B", text_en: "Capital Market" },
      { key: "C", text_en: "Gilt-Edged Market" },
      { key: "D", text_en: "Foreign Exchange Market" },
    ],
    correctOption: "A",
    subject: "Economy",
    explanation:
      "CBLO is a short-term money market instrument introduced by CCIL for institutions to borrow and lend funds against collateral.",
    verified: true,
  },
  // SSC CGL 2024 Tier-1
  {
    paperKey: "ssc-cgl-2024-tier1-s1",
    qNumber: 1,
    questionEn:
      "If x + 1/x = 5, what is the value of x^2 + 1/x^2?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "23" },
      { key: "B", text_en: "25" },
      { key: "C", text_en: "27" },
      { key: "D", text_en: "21" },
    ],
    correctOption: "A",
    subject: "Quantitative Aptitude",
    explanation: "Squaring both sides: x^2 + 1/x^2 + 2 = 25, so x^2 + 1/x^2 = 23.",
    verified: true,
  },
  // RRB NTPC 2022 CBT-1
  {
    paperKey: "rrb-ntpc-2022-cbt1",
    qNumber: 1,
    questionEn:
      "Which Indian railway zone has its headquarters in Hubballi, Karnataka?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "Southern Railway" },
      { key: "B", text_en: "South Western Railway" },
      { key: "C", text_en: "South Central Railway" },
      { key: "D", text_en: "Konkan Railway" },
    ],
    correctOption: "B",
    subject: "General Awareness",
    explanation:
      "South Western Railway (SWR) is headquartered at Hubballi in Karnataka.",
    verified: true,
  },
  // KPSC KAS 2021 Prelims (Bilingual EN + KN)
  {
    paperKey: "kpsc-kas-2021-prelims-gs1",
    qNumber: 1,
    questionEn:
      "Which dynasty built the rock-cut cave temples at Badami in Bagalkot district?",
    questionKn:
      "ಬಾಗಲಕೋಟೆ ಜಿಲ್ಲೆಯ ಬಾದಾಮಿಯಲ್ಲಿರುವ ಬಂಡೆಗಲ್ಲು ಗುಹಾಂತರ ದೇವಾಲಯಗಳನ್ನು ಯಾವ ರಾಜವಂಶವು ನಿರ್ಮಿಸಿತು?",
    optionsJson: [
      { key: "A", text_en: "Hoysalas", text_kn: "ಹೊಯ್ಸಳರು" },
      { key: "B", text_en: "Badami Chalukyas", text_kn: "ಬಾದಾಮಿ ಚಾಲುಕ್ಯರು" },
      { key: "C", text_en: "Rashtrakutas", text_kn: "ರಾಷ್ಟ್ರಕೂಟರು" },
      { key: "D", text_en: "Kadambas", text_kn: "ಕದಂಬರು" },
    ],
    correctOption: "B",
    subject: "Karnataka History",
    explanation:
      "The Badami Chalukyas (6th–8th century CE), particularly Mangalesha and Pulakeshin I, commissioned the Badami cave temples.",
    verified: true,
  },
  // KSP PSI 2023 Paper-II (Bilingual EN + KN)
  {
    paperKey: "ksp-psi-2023-paper2",
    qNumber: 1,
    questionEn:
      "Under which Section of the Indian Penal Code (now BNS) was 'culpable homicide not amounting to murder' punished?",
    questionKn:
      "ಭಾರತೀಯ ದಂಡ ಸಂಹಿತೆಯ ಯಾವ ಕಲಂ ಅಡಿಯಲ್ಲಿ 'ಕೊಲೆಯಾಗದ ದೋಷಾರೋಪಿತ ನರಹತ್ಯೆ'ಗೆ ಶಿಕ್ಷೆ ವಿಧಿಸಲಾಗುತ್ತಿತ್ತು?",
    optionsJson: [
      { key: "A", text_en: "Section 299", text_kn: "ಕಲಂ 299" },
      { key: "B", text_en: "Section 302", text_kn: "ಕಲಂ 302" },
      { key: "C", text_en: "Section 304", text_kn: "ಕಲಂ 304" },
      { key: "D", text_en: "Section 307", text_kn: "ಕಲಂ 307" },
    ],
    correctOption: "C",
    subject: "Law & Policing",
    explanation:
      "Section 299 IPC defines culpable homicide, while Section 304 IPC prescribes punishment for culpable homicide not amounting to murder.",
    verified: true,
  },
  // UPSC CSE 2023 Prelims
  {
    paperKey: "upsc-cse-2023-prelims-gs1",
    qNumber: 1,
    questionEn:
      "In India, which one of the following Constitutional Amendments was widely believed to be enacted to overcome the judicial interpretations of the Fundamental Rights?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "1st Amendment" },
      { key: "B", text_en: "42nd Amendment" },
      { key: "C", text_en: "44th Amendment" },
      { key: "D", text_en: "86th Amendment" },
    ],
    correctOption: "A",
    subject: "Indian Polity",
    explanation:
      "The Constitution (First Amendment) Act, 1951 introduced Article 31A, 31B, and the Ninth Schedule following early Supreme Court rulings on Fundamental Rights.",
    verified: true,
  },
  // SSC CGL 2022 Tier-1
  {
    paperKey: "ssc-cgl-2022-tier1-s1",
    qNumber: 1,
    questionEn:
      "The Battle of Plassey was fought in which year between the British East India Company and Siraj-ud-Daulah?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "1757" },
      { key: "B", text_en: "1764" },
      { key: "C", text_en: "1761" },
      { key: "D", text_en: "1748" },
    ],
    correctOption: "A",
    subject: "Modern History",
    explanation: "The Battle of Plassey took place on 23 June 1757.",
    verified: true,
  },
  // IBPS PO 2025 Prelims
  {
    paperKey: "ibps-po-2025-prelims-s1",
    qNumber: 1,
    questionEn:
      "In a certain code language, 'BANK' is written as 'CCQO'. How is 'LOAN' written in that code?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "MQDR" },
      { key: "B", text_en: "MQCR" },
      { key: "C", text_en: "NPDR" },
      { key: "D", text_en: "MPDR" },
    ],
    correctOption: "A",
    subject: "Reasoning Ability",
    explanation:
      "Each letter shifts forward by +1, +2, +3, +4 respectively: L+1=M, O+2=Q, A+3=D, N+4=R.",
    verified: true,
  },
  // Low-confidence / unverified OCR review queue samples (verified: false)
  {
    paperKey: "kpsc-kas-2021-prelims-gs1",
    qNumber: 2,
    questionEn:
      "[OCR Low-Confidence] Which of the following districts in Karnataka shares a border with both Maharashtra and Goa?",
    questionKn:
      "[OCR ಪರಿಶೀಲನೆ ಬಾಕಿ] ಕರ್ನಾಟಕದ ಕೆಳಗಿನ ಯಾವ ಜಿಲ್ಲೆಯು ಮಹಾರಾಷ್ಟ್ರ ಮತ್ತು ಗೋವಾ ಎರಡರೊಂದಿಗೆ ಗಡಿ ಹಂಚಿಕೊಂಡಿದೆ?",
    optionsJson: [
      { key: "A", text_en: "Uttara Kannada", text_kn: "ಉತ್ತರ ಕನ್ನಡ" },
      { key: "B", text_en: "Belagavi", text_kn: "ಬೆಳಗಾವಿ" },
      { key: "C", text_en: "Dharwad", text_kn: "ಧಾರವಾಡ" },
      { key: "D", text_en: "Vijayapura", text_kn: "ವಿಜಯಪುರ" },
    ],
    correctOption: "B",
    subject: "Karnataka Geography",
    explanation: null,
    verified: false,
  },
  {
    paperKey: "kea-pdo-2024-gs",
    qNumber: 2,
    questionEn:
      "[OCR Low-Confidence] Under the Karnataka Gram Swaraj and Panchayat Raj Act, 1993, how many Gram Sabha meetings must be held at minimum in a year?",
    questionKn:
      "[OCR ಪರಿಶೀಲನೆ ಬಾಕಿ] ಕರ್ನಾಟಕ ಗ್ರಾಮ ಸ್ವರಾಜ್ ಮತ್ತು ಪಂಚಾಯತ್ ರಾಜ್ ಕಾಯ್ದೆ 1993 ರ ಅಡಿಯಲ್ಲಿ ವರ್ಷಕ್ಕೆ ಕನಿಷ್ಠ ಎಷ್ಟು ಗ್ರಾಮ ಸಭೆಗಳನ್ನು ನಡೆಸಬೇಕು?",
    optionsJson: [
      { key: "A", text_en: "One", text_kn: "ಒಂದು" },
      { key: "B", text_en: "Two", text_kn: "ಎರಡು" },
      { key: "C", text_en: "Four", text_kn: "ನಾಲ್ಕು" },
      { key: "D", text_en: "Six", text_kn: "ಆರು" },
    ],
    correctOption: "B",
    subject: "Polity & Rural Development",
    explanation: null,
    verified: false,
  },
  {
    paperKey: "ibps-po-2025-prelims-s1",
    qNumber: 2,
    questionEn:
      "[OCR Low-Confidence] Which repo rate mechanism is used by the Reserve Bank of India to absorb excess liquidity without collateral?",
    questionKn: null,
    optionsJson: [
      { key: "A", text_en: "Standing Deposit Facility (SDF)" },
      { key: "B", text_en: "Marginal Standing Facility (MSF)" },
      { key: "C", text_en: "Bank Rate" },
      { key: "D", text_en: "Cash Reserve Ratio (CRR)" },
    ],
    correctOption: "A",
    subject: "Banking Awareness",
    explanation: null,
    verified: false,
  },
];

export async function seedDatabase(client?: DbClient) {
  const activeClient = client ?? (await import("./index.js")).db;
  const insertedExams = await activeClient
    .insert(exams)
    .values(SEED_EXAMS)
    .onConflictDoNothing({ target: exams.slug })
    .returning({ id: exams.id, slug: exams.slug });

  const allExams =
    insertedExams.length === SEED_EXAMS.length
      ? insertedExams
      : await activeClient
          .select({ id: exams.id, slug: exams.slug })
          .from(exams);

  const examIdBySlug = new Map(allExams.map((e) => [e.slug, e.id]));

  const cycleValues = SEED_CYCLES.flatMap((c) => {
    const examId = examIdBySlug.get(c.examSlug);
    if (!examId) return [];
    return [
      {
        examId,
        year: c.year,
        status: c.status,
        notificationDate: c.notificationDate,
        applyStart: c.applyStart,
        applyEnd: c.applyEnd,
        examDate: c.examDate,
        notificationPdfUrl: c.notificationPdfUrl,
      },
    ];
  });

  if (cycleValues.length > 0) {
    await activeClient
      .insert(examCycles)
      .values(cycleValues)
      .onConflictDoNothing({ target: [examCycles.examId, examCycles.year] });
  }

  const paperIdByKey = new Map<string, number>();

  for (const p of SEED_PAPERS) {
    const examId = examIdBySlug.get(p.examSlug);
    if (!examId) continue;

    const existing = await activeClient.query.pyqPapers.findFirst({
      where: (tbl, { and, eq }) =>
        and(
          eq(tbl.examId, examId),
          eq(tbl.year, p.year),
          eq(tbl.stage, p.stage)
        ),
    });

    if (existing) {
      paperIdByKey.set(p.key, existing.id);
    } else {
      const [inserted] = await activeClient
        .insert(pyqPapers)
        .values({
          examId,
          year: p.year,
          stage: p.stage,
          shift: p.shift,
          language: p.language,
          pdfUrl: p.pdfUrl,
          answerKeyUrl: p.answerKeyUrl,
        })
        .returning({ id: pyqPapers.id });
      if (inserted) {
        paperIdByKey.set(p.key, inserted.id);
      }
    }
  }

  const questionValues = SEED_QUESTIONS.flatMap((q) => {
    const paperId = paperIdByKey.get(q.paperKey);
    if (!paperId) return [];
    return [
      {
        paperId,
        qNumber: q.qNumber,
        questionEn: q.questionEn,
        questionKn: q.questionKn,
        optionsJson: q.optionsJson,
        correctOption: q.correctOption,
        subject: q.subject,
        explanation: q.explanation,
        verified: q.verified,
      },
    ];
  });

  if (questionValues.length > 0) {
    await activeClient
      .insert(questions)
      .values(questionValues)
      .onConflictDoNothing({
        target: [questions.paperId, questions.qNumber],
      });
  }

  return {
    examsCount: allExams.length,
    cyclesCount: cycleValues.length,
    papersCount: paperIdByKey.size,
    questionsCount: questionValues.length,
  };
}

export {
  EXAM_REFERENCE_DATA,
  type ExamCutoffRow,
  type ExamPatternInfo,
  type ExamPatternStage,
  type ExamReferenceData,
  type ExamSyllabusSection,
} from "./reference-data.js";

const isDirectRun =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  seedDatabase()
    .then((res) => {
      console.log("Seed completed:", res);
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
