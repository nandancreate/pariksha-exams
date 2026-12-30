export interface ExamPatternStage {
  stage: string;
  papers: string;
  durationMinutes: number;
  maxMarks: number;
  questionCount?: number;
  notes?: string;
}

export interface ExamPatternInfo {
  stages: ExamPatternStage[];
  negativeMarking: string;
  languages: string[];
}

export interface ExamCutoffRow {
  year: number;
  stage: string;
  category: string;
  cutoffMarks: number;
  maxMarks: number;
}

export interface ExamSyllabusSection {
  stage: string;
  paper: string;
  topics: string[];
}

export interface ExamReferenceData {
  slug: string;
  pattern: ExamPatternInfo;
  cutoffs: ExamCutoffRow[];
  syllabus: ExamSyllabusSection[];
}

export const EXAM_REFERENCE_DATA: Record<string, ExamReferenceData> = {
  "kpsc-kas": {
    slug: "kpsc-kas",
    pattern: {
      stages: [
        {
          stage: "Prelims",
          papers: "Paper-I (GS) + Paper-II (CSAT)",
          durationMinutes: 240,
          maxMarks: 400,
          questionCount: 200,
          notes: "2 papers x 120 mins each, objective MCQ",
        },
        {
          stage: "Mains",
          papers: "Qualifying Languages + Essay + GS I–IV",
          durationMinutes: 900,
          maxMarks: 1250,
          notes: "Descriptive written papers",
        },
        {
          stage: "Interview",
          papers: "Personality Test",
          durationMinutes: 30,
          maxMarks: 50,
        },
      ],
      negativeMarking: "-1/3 per wrong answer in Prelims",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2024, stage: "Prelims", category: "GM", cutoffMarks: 196.5, maxMarks: 400 },
      { year: 2024, stage: "Prelims", category: "2A", cutoffMarks: 184.0, maxMarks: 400 },
      { year: 2024, stage: "Prelims", category: "2B", cutoffMarks: 179.5, maxMarks: 400 },
      { year: 2024, stage: "Prelims", category: "3A", cutoffMarks: 188.0, maxMarks: 400 },
      { year: 2024, stage: "Prelims", category: "3B", cutoffMarks: 189.5, maxMarks: 400 },
      { year: 2024, stage: "Prelims", category: "SC", cutoffMarks: 168.0, maxMarks: 400 },
      { year: 2024, stage: "Prelims", category: "ST", cutoffMarks: 164.5, maxMarks: 400 },
    ],
    syllabus: [
      {
        stage: "Prelims",
        paper: "Paper-I (General Studies)",
        topics: [
          "Current events of State, National and International importance",
          "History of India & Karnataka (Cultural heritage, Vijayanagara, Freedom Struggle)",
          "Indian & Karnataka Geography (River basins, monsoons, agriculture, minerals)",
          "Indian Polity, Constitution & Panchayati Raj",
          "Economy & Sustainable Development",
        ],
      },
      {
        stage: "Prelims",
        paper: "Paper-II (CSAT)",
        topics: [
          "Comprehension & Interpersonal Skills",
          "Logical Reasoning & Analytical Ability",
          "Basic Numeracy & Data Interpretation (Class X level)",
          "State & National General Mental Ability",
        ],
      },
    ],
  },
  "kpsc-fda": {
    slug: "kpsc-fda",
    pattern: {
      stages: [
        {
          stage: "Written",
          papers: "Paper-I (General Kannada / English) + Paper-II (General Knowledge)",
          durationMinutes: 180,
          maxMarks: 200,
          questionCount: 200,
          notes: "Plus Compulsory Kannada qualifying paper where applicable",
        },
      ],
      negativeMarking: "-1/4 per wrong answer",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2023, stage: "Written", category: "GM", cutoffMarks: 152.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "2A", cutoffMarks: 145.5, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "2B", cutoffMarks: 141.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "3A", cutoffMarks: 147.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "3B", cutoffMarks: 148.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "SC", cutoffMarks: 132.5, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "ST", cutoffMarks: 129.0, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "General Kannada / General English",
        topics: [
          "Grammar, Vocabulary & Idioms",
          "Sentence Correction & Comprehension",
          "Official Correspondence & Précis",
        ],
      },
      {
        stage: "Written",
        paper: "General Knowledge",
        topics: [
          "Karnataka & Indian History and Culture",
          "Indian Constitution & State Administration",
          "Everyday Science & Current Affairs",
        ],
      },
    ],
  },
  "kpsc-sda": {
    slug: "kpsc-sda",
    pattern: {
      stages: [
        {
          stage: "Written",
          papers: "Paper-I (Language) + Paper-II (General Knowledge)",
          durationMinutes: 180,
          maxMarks: 200,
          questionCount: 200,
        },
      ],
      negativeMarking: "-1/4 per wrong answer",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2023, stage: "Written", category: "GM", cutoffMarks: 148.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "2A", cutoffMarks: 140.5, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "3B", cutoffMarks: 143.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "SC", cutoffMarks: 128.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "ST", cutoffMarks: 125.0, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "General Knowledge & Language",
        topics: [
          "SSLC-level General Kannada & English Grammar",
          "Karnataka Geography, History & Current Affairs",
          "Basic Arithmetic & Mental Ability",
        ],
      },
    ],
  },
  "kea-pdo": {
    slug: "kea-pdo",
    pattern: {
      stages: [
        {
          stage: "Written",
          papers: "Paper-I (General Knowledge & Language) + Paper-II (Rural Development & Panchayat Raj)",
          durationMinutes: 240,
          maxMarks: 200,
          questionCount: 200,
          notes: "2 papers x 100 marks each",
        },
      ],
      negativeMarking: "-1/4 per wrong answer",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2024, stage: "Written", category: "GM", cutoffMarks: 146.5, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "2A", cutoffMarks: 138.0, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "2B", cutoffMarks: 134.5, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "3A", cutoffMarks: 140.0, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "3B", cutoffMarks: 141.5, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "SC", cutoffMarks: 126.0, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "ST", cutoffMarks: 123.5, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "Paper-I (GK, Kannada, English & Computer)",
        topics: [
          "Current Affairs & Karnataka General Knowledge",
          "General Kannada & General English",
          "Basic Computer Literacy & E-Governance",
        ],
      },
      {
        stage: "Written",
        paper: "Paper-II (Rural Development & Panchayat Raj)",
        topics: [
          "Karnataka Gram Swaraj and Panchayat Raj Act, 1993",
          "73rd Constitutional Amendment & Decentralization",
          "Rural Welfare Schemes (MGNREGA, PMAY-G, Jal Jeevan Mission)",
        ],
      },
    ],
  },
  "kea-va": {
    slug: "kea-va",
    pattern: {
      stages: [
        {
          stage: "Written",
          papers: "Paper-I (GK, Current Affairs & Science) + Paper-II (Kannada, English & Computer)",
          durationMinutes: 240,
          maxMarks: 200,
          questionCount: 200,
        },
      ],
      negativeMarking: "-1/4 per wrong answer",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2024, stage: "Written", category: "GM", cutoffMarks: 142.0, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "2A", cutoffMarks: 135.5, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "3A", cutoffMarks: 137.0, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "SC", cutoffMarks: 122.0, maxMarks: 200 },
      { year: 2024, stage: "Written", category: "ST", cutoffMarks: 119.5, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "Paper-I & Paper-II",
        topics: [
          "Karnataka Revenue Administration & Land Records (Bhoomi)",
          "Indian Constitution, History & Geography",
          "Kannada & English Grammar + MS Office / Computer Basics",
        ],
      },
    ],
  },
  "ksp-psi": {
    slug: "ksp-psi",
    pattern: {
      stages: [
        {
          stage: "ET & PST",
          papers: "Endurance Test & Physical Standard Test",
          durationMinutes: 60,
          maxMarks: 0,
          notes: "Qualifying physical stage",
        },
        {
          stage: "Written",
          papers: "Paper-I (Essay, Précis & Translation) + Paper-II (Objective GS)",
          durationMinutes: 180,
          maxMarks: 200,
          notes: "Paper-I: 50 marks (90 mins), Paper-II: 150 marks (90 mins)",
        },
      ],
      negativeMarking: "-1/4 per wrong answer in Paper-II",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2023, stage: "Written", category: "GM", cutoffMarks: 138.5, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "2A", cutoffMarks: 131.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "2B", cutoffMarks: 127.5, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "3B", cutoffMarks: 133.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "SC", cutoffMarks: 118.0, maxMarks: 200 },
      { year: 2023, stage: "Written", category: "ST", cutoffMarks: 115.5, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "Paper-I (Descriptive)",
        topics: [
          "Essay Writing (English or Kannada)",
          "Précis Writing",
          "Translation (English to Kannada & Kannada to English)",
        ],
      },
      {
        stage: "Written",
        paper: "Paper-II (Objective)",
        topics: [
          "Indian Constitution, BNS / BNSS / BSA & Policing Basics",
          "Karnataka & Indian History, Geography & Economy",
          "Mental Ability & Current Affairs",
        ],
      },
    ],
  },
  "ksp-pc": {
    slug: "ksp-pc",
    pattern: {
      stages: [
        {
          stage: "Written",
          papers: "Objective General Knowledge & Mental Ability",
          durationMinutes: 90,
          maxMarks: 100,
          questionCount: 100,
        },
        {
          stage: "ET & PST",
          papers: "Physical Endurance & Standard Test",
          durationMinutes: 60,
          maxMarks: 0,
          notes: "Qualifying",
        },
      ],
      negativeMarking: "-1/4 per wrong answer",
      languages: ["English", "Kannada"],
    },
    cutoffs: [
      { year: 2023, stage: "Written", category: "GM", cutoffMarks: 74.0, maxMarks: 100 },
      { year: 2023, stage: "Written", category: "2A", cutoffMarks: 68.5, maxMarks: 100 },
      { year: 2023, stage: "Written", category: "3A", cutoffMarks: 70.0, maxMarks: 100 },
      { year: 2023, stage: "Written", category: "SC", cutoffMarks: 61.5, maxMarks: 100 },
      { year: 2023, stage: "Written", category: "ST", cutoffMarks: 59.0, maxMarks: 100 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "General Knowledge & Mental Ability",
        topics: [
          "General Science & Current Affairs",
          "Indian & Karnataka History, Civics & Geography",
          "Logical Reasoning & Basic Arithmetic",
        ],
      },
    ],
  },
  "upsc-cse": {
    slug: "upsc-cse",
    pattern: {
      stages: [
        {
          stage: "Prelims",
          papers: "GS Paper-I + CSAT (Paper-II qualifying 33%)",
          durationMinutes: 240,
          maxMarks: 400,
          questionCount: 180,
          notes: "GS Paper-I: 100 Qs (200 marks), CSAT: 80 Qs (200 marks)",
        },
        {
          stage: "Mains",
          papers: "Essay + GS I–IV + Optional I–II",
          durationMinutes: 1620,
          maxMarks: 1750,
          notes: "Plus qualifying Indian Language & English papers",
        },
        {
          stage: "Interview",
          papers: "Personality Test",
          durationMinutes: 35,
          maxMarks: 275,
        },
      ],
      negativeMarking: "-1/3 per wrong answer in Prelims",
      languages: ["English", "Hindi"],
    },
    cutoffs: [
      { year: 2024, stage: "Prelims", category: "UR", cutoffMarks: 87.98, maxMarks: 200 },
      { year: 2024, stage: "Prelims", category: "EWS", cutoffMarks: 85.92, maxMarks: 200 },
      { year: 2024, stage: "Prelims", category: "OBC", cutoffMarks: 87.28, maxMarks: 200 },
      { year: 2024, stage: "Prelims", category: "SC", cutoffMarks: 79.03, maxMarks: 200 },
      { year: 2024, stage: "Prelims", category: "ST", cutoffMarks: 74.23, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Prelims",
        paper: "GS Paper-I",
        topics: [
          "Current events of National and International importance",
          "History of India and Indian National Movement",
          "Indian and World Geography",
          "Indian Polity and Governance (Constitution, Rights, Public Policy)",
          "Economic and Social Development",
          "Environmental Ecology, Biodiversity and Climate Change",
          "General Science",
        ],
      },
      {
        stage: "Prelims",
        paper: "CSAT (Paper-II)",
        topics: [
          "Comprehension & Decision Making",
          "Logical Reasoning & Analytical Ability",
          "Basic Numeracy & Data Interpretation (Class X level)",
        ],
      },
    ],
  },
  "upsc-cds": {
    slug: "upsc-cds",
    pattern: {
      stages: [
        {
          stage: "Written",
          papers: "English + General Knowledge + Elementary Mathematics (IMA/INA/AFA)",
          durationMinutes: 360,
          maxMarks: 300,
          notes: "OTA candidates take English + GK (200 marks)",
        },
        {
          stage: "SSB Interview",
          papers: "5-Day Psychological, GTO & Personal Interview",
          durationMinutes: 0,
          maxMarks: 300,
        },
      ],
      negativeMarking: "-1/3 per wrong answer",
      languages: ["English", "Hindi"],
    },
    cutoffs: [
      { year: 2024, stage: "Written (IMA)", category: "UR", cutoffMarks: 138.0, maxMarks: 300 },
      { year: 2024, stage: "Written (OTA)", category: "UR", cutoffMarks: 99.0, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Written",
        paper: "English, GK & Elementary Mathematics",
        topics: [
          "Error Spotting, Comprehension, Synonyms & Ordering of Sentences",
          "Indian History, Geography, Polity, Defence Current Affairs & Science",
          "Arithmetic, Algebra, Trigonometry, Geometry & Mensuration",
        ],
      },
    ],
  },
  "ssc-cgl": {
    slug: "ssc-cgl",
    pattern: {
      stages: [
        {
          stage: "Tier-1",
          papers: "Reasoning, General Awareness, Quantitative Aptitude, English",
          durationMinutes: 60,
          maxMarks: 200,
          questionCount: 100,
          notes: "Qualifying screening stage (25 Qs per section)",
        },
        {
          stage: "Tier-2",
          papers: "Paper-I (Maths, Reasoning, English, GA, Computer Knowledge)",
          durationMinutes: 150,
          maxMarks: 390,
          questionCount: 130,
        },
      ],
      negativeMarking: "-0.50 (1/4) in Tier-1; -1 (1/3) in Tier-2",
      languages: ["English", "Hindi"],
    },
    cutoffs: [
      { year: 2024, stage: "Tier-1", category: "UR", cutoffMarks: 153.18, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "OBC", cutoffMarks: 146.26, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "EWS", cutoffMarks: 142.02, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "SC", cutoffMarks: 126.68, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "ST", cutoffMarks: 118.17, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Tier-1 & Tier-2",
        paper: "Quantitative Aptitude & Reasoning",
        topics: [
          "Percentage, Ratio, Profit & Loss, Time & Work, SI/CI",
          "Algebra, Geometry, Trigonometry, Mensuration & Data Interpretation",
          "Coding-Decoding, Syllogism, Series & Non-Verbal Reasoning",
        ],
      },
      {
        stage: "Tier-1 & Tier-2",
        paper: "English & General Awareness",
        topics: [
          "Reading Comprehension, Cloze Test, Active/Passive & Narration",
          "Static GK, History, Polity, Economy, Science & Current Affairs",
        ],
      },
    ],
  },
  "ssc-chsl": {
    slug: "ssc-chsl",
    pattern: {
      stages: [
        {
          stage: "Tier-1",
          papers: "English, General Intelligence, Quantitative Aptitude, General Awareness",
          durationMinutes: 60,
          maxMarks: 200,
          questionCount: 100,
        },
        {
          stage: "Tier-2",
          papers: "Objective Sections + Skill / Typing Test",
          durationMinutes: 135,
          maxMarks: 360,
          questionCount: 120,
        },
      ],
      negativeMarking: "-0.50 (1/4) in Tier-1",
      languages: ["English", "Hindi"],
    },
    cutoffs: [
      { year: 2024, stage: "Tier-1", category: "UR", cutoffMarks: 157.36, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "OBC", cutoffMarks: 156.61, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "EWS", cutoffMarks: 150.51, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "SC", cutoffMarks: 139.65, maxMarks: 200 },
      { year: 2024, stage: "Tier-1", category: "ST", cutoffMarks: 127.47, maxMarks: 200 },
    ],
    syllabus: [
      {
        stage: "Tier-1",
        paper: "10+2 Level Combined Paper",
        topics: [
          "English Grammar, Vocabulary & Comprehension",
          "Arithmetic, Geometry, Mensuration & Trigonometry",
          "General Intelligence & Current Affairs",
        ],
      },
    ],
  },
  "ibps-po": {
    slug: "ibps-po",
    pattern: {
      stages: [
        {
          stage: "Prelims",
          papers: "English (30), Quantitative Aptitude (35), Reasoning (35)",
          durationMinutes: 60,
          maxMarks: 100,
          questionCount: 100,
          notes: "20 mins sectional timing per section",
        },
        {
          stage: "Mains",
          papers: "Reasoning & Computer, GA/Banking, English, DI + Descriptive Letter/Essay",
          durationMinutes: 210,
          maxMarks: 225,
        },
        {
          stage: "Interview",
          papers: "Personal Interview",
          durationMinutes: 20,
          maxMarks: 100,
        },
      ],
      negativeMarking: "-1/4 per wrong answer",
      languages: ["English", "Hindi"],
    },
    cutoffs: [
      { year: 2024, stage: "Prelims", category: "UR", cutoffMarks: 48.5, maxMarks: 100 },
      { year: 2024, stage: "Prelims", category: "OBC", cutoffMarks: 48.5, maxMarks: 100 },
      { year: 2024, stage: "Prelims", category: "EWS", cutoffMarks: 48.5, maxMarks: 100 },
      { year: 2024, stage: "Prelims", category: "SC", cutoffMarks: 43.25, maxMarks: 100 },
      { year: 2024, stage: "Prelims", category: "ST", cutoffMarks: 37.5, maxMarks: 100 },
    ],
    syllabus: [
      {
        stage: "Prelims & Mains",
        paper: "Reasoning, Quant & Banking Awareness",
        topics: [
          "Puzzles, Seating Arrangement, Syllogism & Input-Output",
          "Data Interpretation, Quadratic Equations, Number Series & Arithmetic",
          "RBI Monetary Policy, Banking Terms & Financial Current Affairs",
        ],
      },
    ],
  },
  "rrb-ntpc": {
    slug: "rrb-ntpc",
    pattern: {
      stages: [
        {
          stage: "CBT-1",
          papers: "General Awareness (40), Mathematics (30), Reasoning (30)",
          durationMinutes: 90,
          maxMarks: 100,
          questionCount: 100,
        },
        {
          stage: "CBT-2",
          papers: "General Awareness (50), Mathematics (35), Reasoning (35)",
          durationMinutes: 90,
          maxMarks: 120,
          questionCount: 120,
        },
      ],
      negativeMarking: "-1/3 per wrong answer",
      languages: ["English", "Hindi", "Kannada"],
    },
    cutoffs: [
      { year: 2022, stage: "CBT-1 (Bengaluru)", category: "UR", cutoffMarks: 78.4, maxMarks: 100 },
      { year: 2022, stage: "CBT-1 (Bengaluru)", category: "OBC", cutoffMarks: 73.1, maxMarks: 100 },
      { year: 2022, stage: "CBT-1 (Bengaluru)", category: "EWS", cutoffMarks: 69.8, maxMarks: 100 },
      { year: 2022, stage: "CBT-1 (Bengaluru)", category: "SC", cutoffMarks: 63.5, maxMarks: 100 },
      { year: 2022, stage: "CBT-1 (Bengaluru)", category: "ST", cutoffMarks: 57.2, maxMarks: 100 },
    ],
    syllabus: [
      {
        stage: "CBT-1 & CBT-2",
        paper: "General Awareness, Mathematics & Reasoning",
        topics: [
          "Indian Railways, History, Polity, Geography & General Science",
          "Number System, Decimals, Percentages, Mensuration & Trigonometry",
          "Analogies, Venn Diagrams, Data Sufficiency & Statement-Conclusions",
        ],
      },
    ],
  },
};
