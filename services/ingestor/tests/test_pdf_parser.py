"""Unit tests for PyMuPDF digital extraction, Tesseract OCR fallback, and answer-key matching."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

import fitz  # PyMuPDF
import pytest

from parser.pdf_parser import (
    PdfParserConfig,
    extract_pages_from_pdf,
    match_answer_key,
    parse_answer_key_text,
    parse_pdf,
    parse_questions_from_text,
)


def _make_pdf_bytes(pages_text: list[str]) -> bytes:
    """Create a real in-memory PDF with PyMuPDF for deterministic testing."""
    doc = fitz.open()
    for text in pages_text:
        page = doc.new_page()
        if text:
            page.insert_text((50, 60), text, fontsize=11)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def test_parse_digital_pdf_and_answer_key() -> None:
    digital_text = (
        "1. Which river is known as the Dakshina Ganga in India?\n"
        "(A) Krishna  (B) Godavari\n"
        "(C) Kaveri   (D) Tungabhadra\n"
        "\n"
        "2. Who was the first Chief Minister of Karnataka (then Mysore State)?\n"
        "(A) Kengal Hanumanthaiah\n"
        "(B) K. Chengalaraya Reddy\n"
        "(C) S. Nijalingappa\n"
        "(D) Kadidal Manjappa\n"
    )
    pdf_bytes = _make_pdf_bytes([digital_text])
    answer_key = parse_answer_key_text("1. B\n2 - B\n")

    questions = parse_pdf(
        pdf_bytes,
        exam_slug="kpsc-kas",
        year=2024,
        stage="Prelims",
        subject="General Studies",
        answer_key=answer_key,
    )

    assert len(questions) == 2
    assert questions[0].q_number == 1
    assert "Dakshina Ganga" in (questions[0].question_en or "")
    assert [o.text_en for o in questions[0].options] == [
        "Krishna",
        "Godavari",
        "Kaveri",
        "Tungabhadra",
    ]
    assert questions[0].correct_option == "B"
    assert questions[0].needs_review is False
    assert questions[0].confidence_score == 1.0

    assert questions[1].q_number == 2
    assert questions[1].correct_option == "B"
    assert questions[1].needs_review is False


def test_parse_scanned_pdf_triggers_ocr_eng_kan_fallback() -> None:
    # Empty text layer simulates a scanned image-only PDF page.
    scanned_pdf = _make_pdf_bytes([""])

    ocr_output = (
        "1. What is the capital of Karnataka?\n"
        "ಕರ್ನಾಟಕದ ರಾಜಧಾನಿ ಯಾವುದು?\n"
        "(A) Mysuru ಮೈಸೂರು\n"
        "(B) Bengaluru ಬೆಂಗಳೂರು\n"
        "(C) Hubballi ಹುಬ್ಬಳ್ಳಿ\n"
        "(D) Mangaluru ಮಂಗಳೂರು\n"
    )

    with (
        patch("parser.pdf_parser.pytesseract.image_to_string", return_value=ocr_output) as mock_ocr,
        patch(
            "parser.pdf_parser.pytesseract.image_to_data",
            return_value={"conf": ["88", "92", "85", "90"]},
        ),
    ):
        questions = parse_pdf(
            scanned_pdf,
            exam_slug="kpsc-fda",
            year=2022,
            stage="Paper-1",
            answer_key={1: "B"},
            config=PdfParserConfig(min_digital_chars_per_page=80, ocr_languages="eng+kan"),
        )

    mock_ocr.assert_called_once()
    assert mock_ocr.call_args.kwargs["lang"] == "eng+kan"
    assert len(questions) == 1
    q = questions[0]
    assert q.question_en == "What is the capital of Karnataka?"
    assert q.question_kn == "ಕರ್ನಾಟಕದ ರಾಜಧಾನಿ ಯಾವುದು?"
    assert q.options[1].label == "B"
    assert "Bengaluru" in q.options[1].text_en
    assert "ಬೆಂಗಳೂರು" in (q.options[1].text_kn or "")
    assert q.correct_option == "B"
    assert q.confidence_score <= 0.85
    assert q.needs_review is False


def test_low_confidence_flagging_and_late_answer_key_matching() -> None:
    raw = (
        "1. Identify the correct constitutional amendment for GST.\n"
        "(A) 100th Amendment\n"
        "(B) 101st Amendment\n"
    )
    questions = parse_questions_from_text(
        raw,
        exam_slug="upsc-cse",
        year=2023,
        stage="Prelims",
    )
    assert len(questions) == 1
    q = questions[0]
    assert q.needs_review is True
    assert "missing_options" in q.review_reasons
    assert "unmatched_answer_key" in q.review_reasons
    assert q.confidence_score < 0.75

    matched = match_answer_key(questions, {1: "B"})
    assert matched[0].correct_option == "B"
    assert "unmatched_answer_key" not in matched[0].review_reasons
    assert "missing_options" in matched[0].review_reasons
    assert matched[0].needs_review is True


def test_parse_answer_key_text_handles_dropped_questions() -> None:
    key_text = "1. A  2. C  3. X  4) D  Q5: *"
    mapping = parse_answer_key_text(key_text)
    assert mapping == {1: "A", 2: "C", 3: "DROPPED", 4: "D", 5: "DROPPED"}


def test_pdf_parser_rejects_oversized_bytes_and_file(tmp_path: Path) -> None:
    pdf_bytes = _make_pdf_bytes(["1. Sample?\n(A) 1 (B) 2 (C) 3 (D) 4"])
    tiny_limit = len(pdf_bytes) - 1

    with pytest.raises(ValueError, match="max_bytes"):
        extract_pages_from_pdf(pdf_bytes, max_bytes=tiny_limit)

    pdf_file = tmp_path / "oversized.pdf"
    pdf_file.write_bytes(pdf_bytes)
    with pytest.raises(ValueError, match="max_bytes"):
        parse_pdf(
            pdf_file,
            exam_slug="kpsc-kas",
            year=2024,
            stage="Prelims",
            max_bytes=tiny_limit,
        )


def test_pdf_parser_rejects_excessive_page_count() -> None:
    four_page_pdf = _make_pdf_bytes(["Page 1", "Page 2", "Page 3", "Page 4"])

    with pytest.raises(ValueError, match="max_pages"):
        extract_pages_from_pdf(four_page_pdf, max_pages=3)

    with pytest.raises(ValueError, match="max_pages"):
        parse_pdf(
            four_page_pdf,
            exam_slug="upsc-cse",
            year=2024,
            stage="Prelims",
            max_pages=3,
        )
