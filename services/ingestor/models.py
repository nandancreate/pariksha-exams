"""Pydantic v2 data models for exam cycle updates and parsed PYQ questions."""

from __future__ import annotations

from datetime import date, datetime, timezone
from enum import Enum
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator


class ExamStage(str, Enum):
    """Canonical exam lifecycle stages matching packages/db schema."""

    UPCOMING = "Upcoming"
    NOTIFICATION_OUT = "Notification Out"
    APPLICATION_OPEN = "Application Open"
    ADMIT_CARD = "Admit Card"
    EXAM_DATE = "Exam Date"
    ANSWER_KEY = "Answer Key"
    RESULT = "Result"


BoardName = Literal["KPSC", "KEA", "KSP", "UPSC", "SSC", "IBPS", "RRB"]
DocType = Literal["notification", "question_paper", "answer_key", "other"]


class ExamCycleUpdate(BaseModel):
    """Normalized exam lifecycle update scraped from an official portal."""

    exam_slug: str = Field(..., min_length=2, max_length=100)
    board: BoardName
    year: int = Field(..., ge=2010, le=2035)
    status: ExamStage
    title: str = Field(..., min_length=3, max_length=500)
    notification_date: Optional[date] = None
    apply_start: Optional[date] = None
    apply_end: Optional[date] = None
    exam_date: Optional[date] = None
    notification_pdf_url: Optional[str] = None
    answer_key_url: Optional[str] = None
    source_url: str = Field(..., min_length=8)
    fetched_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    @field_validator("exam_slug")
    @classmethod
    def _normalize_slug(cls, value: str) -> str:
        slug = value.strip().lower().replace("_", "-")
        if not slug:
            raise ValueError("exam_slug must not be empty")
        return slug

    @field_validator("title")
    @classmethod
    def _clean_title(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if not cleaned:
            raise ValueError("title must not be empty")
        return cleaned

    @field_validator("source_url", "notification_pdf_url", "answer_key_url")
    @classmethod
    def _validate_http_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        trimmed = value.strip()
        if not (trimmed.startswith("https://") or trimmed.startswith("http://")):
            raise ValueError(f"URL must start with http:// or https://: {value!r}")
        return trimmed


class PyqLink(BaseModel):
    """Official question paper or answer key link discovered by a scraper."""

    title: str = Field(..., min_length=2, max_length=500)
    url: str = Field(..., min_length=8)
    doc_type: DocType = "question_paper"
    board: BoardName
    exam_slug: Optional[str] = None
    year: Optional[int] = Field(default=None, ge=2010, le=2035)
    stage: Optional[str] = None
    published_date: Optional[date] = None

    @field_validator("url")
    @classmethod
    def _validate_url(cls, value: str) -> str:
        trimmed = value.strip()
        if not (trimmed.startswith("https://") or trimmed.startswith("http://")):
            raise ValueError(f"URL must start with http:// or https://: {value!r}")
        return trimmed


class QuestionOption(BaseModel):
    """Single MCQ option supporting English and Kannada text."""

    label: str = Field(..., min_length=1, max_length=4)
    text_en: str = ""
    text_kn: Optional[str] = None

    @field_validator("label")
    @classmethod
    def _normalize_label(cls, value: str) -> str:
        norm = value.strip().upper().rstrip(".)")
        if norm not in {"A", "B", "C", "D", "E"}:
            raise ValueError(f"Option label must be A-E, got {value!r}")
        return norm


class ParsedQuestion(BaseModel):
    """Structured PYQ question extracted from a digital or scanned PDF."""

    q_number: int = Field(default=1, ge=1)
    question_en: Optional[str] = None
    question_kn: Optional[str] = None
    options: list[QuestionOption] = Field(default_factory=list)
    correct_option: Optional[str] = None
    year: int = Field(..., ge=2010, le=2035)
    exam_slug: str = Field(..., min_length=2, max_length=100)
    stage: str = Field(..., min_length=2, max_length=64)
    subject: Optional[str] = None
    paper_id: Optional[str] = None
    confidence_score: float = Field(default=1.0, ge=0.0, le=1.0)
    needs_review: bool = False
    review_reasons: list[str] = Field(default_factory=list)

    @field_validator("exam_slug")
    @classmethod
    def _normalize_exam_slug(cls, value: str) -> str:
        return value.strip().lower().replace("_", "-")

    @field_validator("options", mode="before")
    @classmethod
    def _coerce_options(cls, value: Any) -> list[Any]:
        if isinstance(value, dict):
            return [
                {"label": str(k), "text_en": str(v) if v is not None else ""}
                for k, v in value.items()
            ]
        if isinstance(value, list):
            coerced: list[Any] = []
            labels = ["A", "B", "C", "D", "E"]
            for idx, item in enumerate(value):
                if isinstance(item, str) and idx < len(labels):
                    coerced.append({"label": labels[idx], "text_en": item})
                else:
                    coerced.append(item)
            return coerced
        return value

    @field_validator("correct_option")
    @classmethod
    def _normalize_correct_option(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        norm = value.strip().upper().rstrip(".)")
        if norm in {"X", "*", "GRACE", "DROPPED"}:
            return "DROPPED"
        if norm not in {"A", "B", "C", "D", "E"}:
            raise ValueError(f"correct_option must be A-E or DROPPED, got {value!r}")
        return norm

    @model_validator(mode="after")
    def _validate_question_and_flags(self) -> "ParsedQuestion":
        en = (self.question_en or "").strip() or None
        kn = (self.question_kn or "").strip() or None
        self.question_en = en
        self.question_kn = kn

        if en is None and kn is None:
            raise ValueError("At least one of question_en or question_kn must be non-empty")

        reasons = list(self.review_reasons)
        if len(self.options) < 4 and "missing_options" not in reasons:
            reasons.append("missing_options")
        if self.correct_option is None and "unmatched_answer_key" not in reasons:
            reasons.append("unmatched_answer_key")
        if self.confidence_score < 0.75 and "low_confidence" not in reasons:
            reasons.append("low_confidence")

        self.review_reasons = reasons
        if reasons:
            self.needs_review = True
        return self
