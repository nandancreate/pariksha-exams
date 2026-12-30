import type { ExamLevel } from "@exams/db/schema";

export type KarnatakaCategory = "GM" | "2A" | "2B" | "3A" | "3B" | "SC" | "ST";
export type CentralCategory = "UR" | "OBC" | "EWS" | "SC" | "ST";
export type EligibilityCategory = KarnatakaCategory | CentralCategory;
export type KarnatakaCadre = "RPC" | "HK";

export type EducationLevel =
  | "SSLC_10"
  | "PUC_12"
  | "DIPLOMA"
  | "GRADUATE"
  | "POST_GRADUATE";

export interface EligibilityInput {
  examSlug?: string;
  jurisdiction?: ExamLevel;
  category: EligibilityCategory;
  dateOfBirth: string; // YYYY-MM-DD
  education: EducationLevel;
  referenceDate?: string; // YYYY-MM-DD, defaults to exam cutoff or today
  cadre?: KarnatakaCadre;
  isPwd?: boolean;
  isExServiceman?: boolean;
  isRuralOrKannadaMedium?: boolean;
}

export interface ExamEligibilityRule {
  examSlug: string;
  examName: string;
  jurisdiction: ExamLevel;
  minAge: number;
  baseMaxAge: number;
  requiredEducation: EducationLevel;
  educationLabel: string;
  cutoffDate: string; // YYYY-MM-DD
  notes?: string;
}

export interface AgeBreakdown {
  years: number;
  months: number;
  days: number;
  decimalYears: number;
}

export interface EligibilityCheckResult {
  examSlug: string;
  examName: string;
  jurisdiction: ExamLevel;
  eligible: boolean;
  ageEligible: boolean;
  educationEligible: boolean;
  categoryValidForJurisdiction: boolean;
  ageAtCutoff: AgeBreakdown;
  minAge: number;
  baseMaxAge: number;
  categoryRelaxationYears: number;
  additionalRelaxationYears: number;
  effectiveMaxAge: number;
  requiredEducation: EducationLevel;
  educationLabel: string;
  cutoffDate: string;
  cadreNote?: string | null;
  reasons: string[];
}

const EDUCATION_RANK: Record<EducationLevel, number> = {
  SSLC_10: 1,
  PUC_12: 2,
  DIPLOMA: 2,
  GRADUATE: 3,
  POST_GRADUATE: 4,
};

export const KARNATAKA_CATEGORIES: readonly KarnatakaCategory[] = [
  "GM",
  "2A",
  "2B",
  "3A",
  "3B",
  "SC",
  "ST",
];

export const CENTRAL_CATEGORIES: readonly CentralCategory[] = [
  "UR",
  "OBC",
  "EWS",
  "SC",
  "ST",
];

const KA_RELAXATION_YEARS: Record<KarnatakaCategory, number> = {
  GM: 0,
  "2A": 3,
  "2B": 3,
  "3A": 3,
  "3B": 3,
  SC: 5,
  ST: 5,
};

const CENTRAL_RELAXATION_YEARS: Record<CentralCategory, number> = {
  UR: 0,
  OBC: 3,
  EWS: 0,
  SC: 5,
  ST: 5,
};

export const EXAM_ELIGIBILITY_RULES: readonly ExamEligibilityRule[] = [
  {
    examSlug: "kpsc-kas",
    examName: "KPSC Gazetted Probationers (KAS)",
    jurisdiction: "STATE_KA",
    minAge: 21,
    baseMaxAge: 35,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree from a recognized university",
    cutoffDate: "2026-03-25",
    notes: "Rural & Kannada Medium reservations apply horizontally as per Karnataka rules.",
  },
  {
    examSlug: "kpsc-fda",
    examName: "KPSC First Division Assistant (FDA)",
    jurisdiction: "STATE_KA",
    minAge: 18,
    baseMaxAge: 35,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree from a recognized university",
    cutoffDate: "2026-07-01",
  },
  {
    examSlug: "kpsc-sda",
    examName: "KPSC Second Division Assistant (SDA)",
    jurisdiction: "STATE_KA",
    minAge: 18,
    baseMaxAge: 35,
    requiredEducation: "PUC_12",
    educationLabel: "2nd PUC / Class 12 or equivalent Diploma",
    cutoffDate: "2026-07-01",
  },
  {
    examSlug: "kea-pdo",
    examName: "KEA Panchayat Development Officer (PDO)",
    jurisdiction: "STATE_KA",
    minAge: 18,
    baseMaxAge: 35,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree from a recognized university",
    cutoffDate: "2026-04-10",
  },
  {
    examSlug: "kea-va",
    examName: "KEA Village Accountant (VA)",
    jurisdiction: "STATE_KA",
    minAge: 18,
    baseMaxAge: 35,
    requiredEducation: "PUC_12",
    educationLabel: "2nd PUC / Class 12 from a recognized board",
    cutoffDate: "2026-04-03",
  },
  {
    examSlug: "ksp-psi",
    examName: "KSP Police Sub-Inspector (PSI)",
    jurisdiction: "STATE_KA",
    minAge: 21,
    baseMaxAge: 30,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree from a recognized university",
    cutoffDate: "2026-02-15",
    notes: "Physical Endurance & Standard Tests (PET/PST) apply.",
  },
  {
    examSlug: "ksp-pc",
    examName: "KSP Police Constable (PC)",
    jurisdiction: "STATE_KA",
    minAge: 18,
    baseMaxAge: 25,
    requiredEducation: "PUC_12",
    educationLabel: "2nd PUC / Class 12 or equivalent",
    cutoffDate: "2026-06-01",
    notes: "Physical Endurance & Standard Tests (PET/PST) apply.",
  },
  {
    examSlug: "upsc-cse",
    examName: "UPSC Civil Services Examination (CSE)",
    jurisdiction: "CENTRAL",
    minAge: 21,
    baseMaxAge: 32,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree from a recognized university",
    cutoffDate: "2026-08-01",
    notes: "Attempt limits: 6 (UR/EWS), 9 (OBC), Unlimited up to max age (SC/ST).",
  },
  {
    examSlug: "upsc-cds",
    examName: "UPSC Combined Defence Services (CDS)",
    jurisdiction: "CENTRAL",
    minAge: 19,
    baseMaxAge: 25,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree (Engineering for IMA/INA/AFA)",
    cutoffDate: "2026-01-01",
    notes: "Defence academies have strict upper age limits with no category relaxation.",
  },
  {
    examSlug: "ssc-cgl",
    examName: "SSC Combined Graduate Level (CGL)",
    jurisdiction: "CENTRAL",
    minAge: 18,
    baseMaxAge: 30,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree from a recognized university",
    cutoffDate: "2026-08-01",
  },
  {
    examSlug: "ssc-chsl",
    examName: "SSC Combined Higher Secondary Level (CHSL)",
    jurisdiction: "CENTRAL",
    minAge: 18,
    baseMaxAge: 27,
    requiredEducation: "PUC_12",
    educationLabel: "Class 12 / 2nd PUC from a recognized board",
    cutoffDate: "2026-08-01",
  },
  {
    examSlug: "ibps-po",
    examName: "IBPS Probationary Officer (PO / MT)",
    jurisdiction: "CENTRAL",
    minAge: 20,
    baseMaxAge: 30,
    requiredEducation: "GRADUATE",
    educationLabel: "Bachelor's Degree in any discipline",
    cutoffDate: "2026-08-01",
  },
  {
    examSlug: "rrb-ntpc",
    examName: "RRB Non-Technical Popular Categories (NTPC)",
    jurisdiction: "CENTRAL",
    minAge: 18,
    baseMaxAge: 33,
    requiredEducation: "PUC_12",
    educationLabel: "Class 12 (Undergraduate posts) / Graduate (Level 4-6 posts)",
    cutoffDate: "2026-07-01",
  },
];

export function parseIsoDateUtc(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function calculateAgeOnDate(
  dobStr: string,
  referenceDateStr: string
): AgeBreakdown {
  const dob = parseIsoDateUtc(dobStr);
  const ref = parseIsoDateUtc(referenceDateStr);

  if (!dob || !ref) {
    throw new Error("Invalid ISO date format. Expected YYYY-MM-DD.");
  }

  if (dob.getTime() > ref.getTime()) {
    return { years: 0, months: 0, days: 0, decimalYears: 0 };
  }

  let years = ref.getUTCFullYear() - dob.getUTCFullYear();
  let months = ref.getUTCMonth() - dob.getUTCMonth();
  let days = ref.getUTCDate() - dob.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(
      Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 0)
    ).getUTCDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const decimalYears =
    Math.round((years + months / 12 + days / 365.25) * 100) / 100;

  return { years, months, days, decimalYears };
}

export function isCategoryValidForJurisdiction(
  category: EligibilityCategory,
  jurisdiction: ExamLevel
): boolean {
  if (jurisdiction === "STATE_KA") {
    return (KARNATAKA_CATEGORIES as readonly string[]).includes(category);
  }
  return (CENTRAL_CATEGORIES as readonly string[]).includes(category);
}

export function getCategoryRelaxationYears(
  category: EligibilityCategory,
  jurisdiction: ExamLevel
): number {
  if (jurisdiction === "STATE_KA") {
    return KA_RELAXATION_YEARS[category as KarnatakaCategory] ?? 0;
  }
  return CENTRAL_RELAXATION_YEARS[category as CentralCategory] ?? 0;
}

export function evaluateRule(
  rule: ExamEligibilityRule,
  input: EligibilityInput
): EligibilityCheckResult {
  const cutoffDate = input.referenceDate?.trim() || rule.cutoffDate;
  const ageAtCutoff = calculateAgeOnDate(input.dateOfBirth, cutoffDate);

  const categoryValid = isCategoryValidForJurisdiction(
    input.category,
    rule.jurisdiction
  );

  // UPSC CDS does not grant category/PwD age relaxation.
  const noRelaxationExam = rule.examSlug === "upsc-cds";

  const categoryRelaxationYears =
    categoryValid && !noRelaxationExam
      ? getCategoryRelaxationYears(input.category, rule.jurisdiction)
      : 0;

  let additionalRelaxationYears = 0;
  if (!noRelaxationExam) {
    if (input.isPwd) {
      additionalRelaxationYears += 10;
    }
    if (input.isExServiceman) {
      additionalRelaxationYears += 3;
    }
  }

  const effectiveMaxAge =
    rule.baseMaxAge + categoryRelaxationYears + additionalRelaxationYears;

  const meetsMinAge = ageAtCutoff.years >= rule.minAge;
  const meetsMaxAge =
    ageAtCutoff.years < effectiveMaxAge ||
    (ageAtCutoff.years === effectiveMaxAge &&
      ageAtCutoff.months === 0 &&
      ageAtCutoff.days === 0);

  const ageEligible = meetsMinAge && meetsMaxAge;

  const educationEligible =
    EDUCATION_RANK[input.education] >= EDUCATION_RANK[rule.requiredEducation];

  const reasons: string[] = [];

  if (!categoryValid) {
    const expected =
      rule.jurisdiction === "STATE_KA"
        ? "GM, 2A, 2B, 3A, 3B, SC, ST"
        : "UR, OBC, EWS, SC, ST";
    reasons.push(
      `Category "${input.category}" is not valid for ${
        rule.jurisdiction === "STATE_KA" ? "Karnataka State" : "Central"
      } exams (expected: ${expected}).`
    );
  }

  if (!meetsMinAge) {
    reasons.push(
      `Minimum age is ${rule.minAge} years as of ${cutoffDate} (calculated: ${ageAtCutoff.years}y ${ageAtCutoff.months}m).`
    );
  }

  if (!meetsMaxAge) {
    reasons.push(
      `Exceeds maximum age of ${effectiveMaxAge} years (${rule.baseMaxAge} base + ${categoryRelaxationYears} category + ${additionalRelaxationYears} additional) as of ${cutoffDate}.`
    );
  }

  if (!educationEligible) {
    reasons.push(`Requires ${rule.educationLabel}.`);
  }

  if (
    input.isRuralOrKannadaMedium &&
    rule.jurisdiction === "STATE_KA" &&
    reasons.length === 0
  ) {
    reasons.push(
      "Eligible for Karnataka Rural / Kannada Medium horizontal reservation quota."
    );
  }

  if (rule.notes && reasons.length === 0) {
    reasons.push(rule.notes);
  }

  const eligible = categoryValid && ageEligible && educationEligible;

  let cadreNote: string | null = null;
  if (rule.jurisdiction === "STATE_KA" && input.cadre) {
    cadreNote =
      input.cadre === "HK"
        ? "Article 371(J) Kalyana Karnataka (HK) Local Cadre: regional reservation applies across Bidar, Kalaburagi, Yadgir, Raichur, Koppal, Ballari & Vijayanagara."
        : "Residual Parent Cadre (RPC): statewide open merit & category-wise seats outside 371(J) local cadre.";
  }

  return {
    examSlug: rule.examSlug,
    examName: rule.examName,
    jurisdiction: rule.jurisdiction,
    eligible,
    ageEligible,
    educationEligible,
    categoryValidForJurisdiction: categoryValid,
    ageAtCutoff,
    minAge: rule.minAge,
    baseMaxAge: rule.baseMaxAge,
    categoryRelaxationYears,
    additionalRelaxationYears,
    effectiveMaxAge,
    requiredEducation: rule.requiredEducation,
    educationLabel: rule.educationLabel,
    cutoffDate,
    cadreNote,
    reasons,
  };
}

export function checkEligibility(
  input: EligibilityInput
): EligibilityCheckResult[] {
  let rules = EXAM_ELIGIBILITY_RULES;

  if (input.examSlug) {
    rules = rules.filter((r) => r.examSlug === input.examSlug);
  } else if (input.jurisdiction) {
    rules = rules.filter((r) => r.jurisdiction === input.jurisdiction);
  } else {
    const isKa = (KARNATAKA_CATEGORIES as readonly string[]).includes(
      input.category
    );
    const isCentral = (CENTRAL_CATEGORIES as readonly string[]).includes(
      input.category
    );
    if (isKa && !isCentral) {
      rules = rules.filter((r) => r.jurisdiction === "STATE_KA");
    } else if (isCentral && !isKa) {
      rules = rules.filter((r) => r.jurisdiction === "CENTRAL");
    }
  }

  return rules.map((rule) => evaluateRule(rule, input));
}
