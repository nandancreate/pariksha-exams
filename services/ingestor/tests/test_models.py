"""Unit tests for Pydantic models in models.py."""

from __future__ import annotations

from datetime import date

import pytest
from pydantic import ValidationError

from models import ExamCycleUpdate, ExamStage, ParsedQuestion, PyqLink


def test_exam_cycle_update_normalizes_slug_and_title() -> None:
    update = ExamCycleUpdate(
        exam_slug=" KPSC_KAS ",
        board="KPSC",
        year=2025,
        status=ExamStage.NOTIFICATION_OUT,
        title="  Gazetted   Probationers  Notification 2025  ",
        notification_date=date(2025, 2, 10),
        notification_pdf_url="https://kpsc.kar.nic.in/kas2025.pdf",
        source_url="https://kpsc.kar.nic.in/notification.html",
    )
    assert update.exam_slug == "kpsc-kas"
    assert update.title == "Gazetted Probationers Notification 2025"
    assert update.status == ExamStage.NOTIFICATION_OUT


def test_exam_cycle_update_rejects_non_http_url() -> None:
    with pytest.raises(ValidationError):
        ExamCycleUpdate(
            exam_slug="upsc-cse",
            board="UPSC",
            year=2025,
            status=ExamStage.UPCOMING,
            title="UPSC CSE 2025",
            source_url="javascript:alert(1)",
        )


def test_parsed_question_coerces_dict_options_and_passes_when_complete() -> None:
    q = ParsedQuestion(
        q_number=1,
        question_en="Which article of the Constitution deals with Finance Commission?",
        options={
            "a": "Article 260",
            "b": "Article 280",
            "c": "Article 300",
            "d": "Article 324",
        },
        correct_option="b)",
        year=2024,
        exam_slug="upsc_cse",
        stage="Prelims",
        subject="Polity",
        confidence_score=0.95,
    )
    assert q.exam_slug == "upsc-cse"
    assert q.correct_option == "B"
    assert [opt.label for opt in q.options] == ["A", "B", "C", "D"]
    assert q.needs_review is False
    assert q.review_reasons == []


def test_parsed_question_flags_low_confidence_missing_options_and_key() -> None:
    q = ParsedQuestion(
        q_number=12,
        question_kn="ಕರ್ನಾಟಕದ ರಾಜಧಾನಿ ಯಾವುದು?",
        options=["ಬೆಂಗಳೂರು", "ಮೈಸೂರು"],
        correct_option=None,
        year=2023,
        exam_slug="kpsc-fda",
        stage="Paper-1",
        confidence_score=0.62,
    )
    assert q.needs_review is True
    assert "missing_options" in q.review_reasons
    assert "unmatched_answer_key" in q.review_reasons
    assert "low_confidence" in q.review_reasons


def test_parsed_question_requires_english_or_kannada_text() -> None:
    with pytest.raises(ValidationError):
        ParsedQuestion(
            q_number=1,
            question_en="   ",
            question_kn=None,
            year=2024,
            exam_slug="ssc-cgl",
            stage="Tier-1",
        )


def test_pyq_link_validates_url() -> None:
    link = PyqLink(
        title="UPSC CSE Prelims GS-1 2024",
        url="https://upsc.gov.in/sites/default/files/QP-CSP-24-GS1.pdf",
        board="UPSC",
        year=2024,
    )
    assert link.doc_type == "question_paper"
