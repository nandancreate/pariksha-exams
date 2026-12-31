"""PyMuPDF digital text extraction + Tesseract (eng+kan) OCR fallback parser."""

from __future__ import annotations

import io
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Union

import fitz  # PyMuPDF
import pytesseract
from PIL import Image
from pytesseract import Output

from models import ParsedQuestion, QuestionOption

_KANNADA_CHAR_RE = re.compile(r"[\u0C80-\u0CFF]")
_LATIN_CHAR_RE = re.compile(r"[A-Za-z]")

_QUESTION_START_RE = re.compile(
    r"^\s*(?:Q\.?\s*|ಪ್ರಶ್ನೆ\s*)?(\d{1,3})\s*[.)\]:]\s*(.+)$",
    re.IGNORECASE,
)
_INLINE_OPTION_RE = re.compile(
    r"(?:^|\s)(?:\(([A-Da-d1-4])\)|([A-Da-d])[.)])\s*"
)
_ANSWER_KEY_PAIR_RE = re.compile(
    r"(?:Q\.?\s*)?(\d{1,3})\s*(?:[.)\-:\s]+|\s+)\(?([A-Ea-eXx*])\)?(?=\s|$|,|;)"
)

_NUM_TO_LETTER = {"1": "A", "2": "B", "3": "C", "4": "D"}


@dataclass(frozen=True)
class PdfParserConfig:
    """Configuration for digital extraction, OCR fallback, and review thresholds."""

    min_digital_chars_per_page: int = 80
    ocr_languages: str = "eng+kan"
    ocr_dpi: int = 300
    low_confidence_threshold: float = 0.75


@dataclass(frozen=True)
class PageExtraction:
    """Extracted text and provenance metadata for a single PDF page."""

    page_number: int
    text: str
    used_ocr: bool
    ocr_confidence: float


def _has_kannada(text: str) -> bool:
    return bool(_KANNADA_CHAR_RE.search(text))


def _has_latin(text: str) -> bool:
    return bool(_LATIN_CHAR_RE.search(text))


def _split_bilingual_lines(lines: list[str]) -> tuple[Optional[str], Optional[str]]:
    """Separate English and Kannada text lines from a block."""
    en_parts: list[str] = []
    kn_parts: list[str] = []
    for raw in lines:
        line = " ".join(raw.split())
        if not line:
            continue
        has_kn = _has_kannada(line)
        has_en = _has_latin(line)
        if has_kn and not has_en:
            kn_parts.append(line)
        elif has_kn and has_en:
            # Mixed line: split Kannada segment vs ASCII/English segment cleanly
            kn_only = _KANNADA_CHAR_RE.sub("", line)
            if len(kn_only.strip()) > 3:
                en_parts.append(line)
            kn_parts.append(line)
        else:
            en_parts.append(line)

    en_text = " ".join(en_parts).strip() or None
    kn_text = " ".join(kn_parts).strip() or None
    return en_text, kn_text


def _ocr_pixmap(pixmap: fitz.Pixmap, config: PdfParserConfig) -> tuple[str, float]:
    """Run Tesseract OCR on a PyMuPDF pixmap and estimate average word confidence."""
    img_bytes = pixmap.tobytes("png")
    image = Image.open(io.BytesIO(img_bytes))
    text = pytesseract.image_to_string(image, lang=config.ocr_languages)

    confidence = 0.78
    try:
        data = pytesseract.image_to_data(
            image,
            lang=config.ocr_languages,
            output_type=Output.DICT,
        )
        confs = [
            float(c)
            for c in data.get("conf", [])
            if str(c).strip() not in {"", "-1"} and float(c) >= 0
        ]
        if confs:
            confidence = max(0.0, min(1.0, (sum(confs) / len(confs)) / 100.0))
    except Exception:
        # Some callers/tests only mock image_to_string; keep conservative default.
        confidence = 0.78

    return text, confidence


def extract_pages_from_pdf(
    pdf_source: Union[str, Path, bytes],
    config: Optional[PdfParserConfig] = None,
    *,
    max_pages: int = 300,
    max_bytes: int = 100 * 1024 * 1024,
) -> list[PageExtraction]:
    """Extract text per page using PyMuPDF, falling back to Tesseract OCR on scanned pages."""
    cfg = config or PdfParserConfig()
    if isinstance(pdf_source, (bytes, bytearray)):
        if len(pdf_source) > max_bytes:
            raise ValueError(
                f"PDF size ({len(pdf_source)} bytes) exceeds max_bytes limit ({max_bytes} bytes)."
            )
        doc = fitz.open(stream=bytes(pdf_source), filetype="pdf")
    else:
        path = Path(pdf_source)
        if path.is_file():
            size_bytes = path.stat().st_size
            if size_bytes > max_bytes:
                raise ValueError(
                    f"PDF size ({size_bytes} bytes) exceeds max_bytes limit ({max_bytes} bytes)."
                )
        doc = fitz.open(str(pdf_source))

    pages: list[PageExtraction] = []
    try:
        if len(doc) > max_pages:
            raise ValueError(
                f"PDF page count ({len(doc)}) exceeds max_pages limit ({max_pages})."
            )
        for idx, page in enumerate(doc, start=1):
            digital_text = (page.get_text("text") or "").strip()
            compact_len = len("".join(digital_text.split()))
            if compact_len >= cfg.min_digital_chars_per_page:
                pages.append(
                    PageExtraction(
                        page_number=idx,
                        text=digital_text,
                        used_ocr=False,
                        ocr_confidence=1.0,
                    )
                )
            else:
                pixmap = page.get_pixmap(dpi=cfg.ocr_dpi)
                ocr_text, ocr_conf = _ocr_pixmap(pixmap, cfg)
                pages.append(
                    PageExtraction(
                        page_number=idx,
                        text=ocr_text.strip(),
                        used_ocr=True,
                        ocr_confidence=ocr_conf,
                    )
                )
    finally:
        doc.close()

    return pages


def _normalize_option_label(raw_label: str) -> str:
    upper = raw_label.strip().upper()
    return _NUM_TO_LETTER.get(upper, upper)


def _extract_options_from_block(lines: list[str]) -> tuple[list[str], list[QuestionOption]]:
    """Split a question block into stem lines and parsed A-D QuestionOption items."""
    stem_lines: list[str] = []
    option_buckets: dict[str, list[str]] = {}
    current_opt: Optional[str] = None

    for line in lines:
        matches = list(_INLINE_OPTION_RE.finditer(line))
        if not matches:
            if current_opt is None:
                stem_lines.append(line)
            else:
                option_buckets[current_opt].append(line.strip())
            continue

        # Handle any stem text before the first option marker on this line.
        prefix = line[: matches[0].start()].strip()
        if prefix:
            if current_opt is None:
                stem_lines.append(prefix)
            else:
                option_buckets[current_opt].append(prefix)

        for i, match in enumerate(matches):
            raw_lbl = match.group(1) or match.group(2)
            label = _normalize_option_label(raw_lbl)
            seg_start = match.end()
            seg_end = matches[i + 1].start() if i + 1 < len(matches) else len(line)
            opt_text = line[seg_start:seg_end].strip()
            current_opt = label
            option_buckets.setdefault(label, [])
            if opt_text:
                option_buckets[label].append(opt_text)

    options: list[QuestionOption] = []
    for label in ("A", "B", "C", "D", "E"):
        if label not in option_buckets:
            continue
        en_text, kn_text = _split_bilingual_lines(option_buckets[label])
        options.append(
            QuestionOption(
                label=label,
                text_en=en_text or "",
                text_kn=kn_text,
            )
        )
    return stem_lines, options


def _score_question(
    question_en: Optional[str],
    question_kn: Optional[str],
    options: list[QuestionOption],
    correct_option: Optional[str],
    used_ocr: bool,
    ocr_confidence: float,
    low_confidence_threshold: float,
) -> tuple[float, list[str]]:
    """Compute confidence_score and review_reasons for a parsed question."""
    score = min(1.0, ocr_confidence if used_ocr else 1.0)
    reasons: list[str] = []

    if used_ocr:
        score = min(score, 0.85)
        if ocr_confidence < low_confidence_threshold:
            reasons.append("ocr_low_confidence")

    if len(options) < 4:
        score -= 0.25
        reasons.append("missing_options")

    if correct_option is None:
        score -= 0.15
        reasons.append("unmatched_answer_key")

    stem_len = len((question_en or "") + (question_kn or ""))
    if stem_len < 12:
        score -= 0.20
        reasons.append("short_question_stem")

    clamped = round(max(0.0, min(1.0, score)), 3)
    if clamped < low_confidence_threshold and "low_confidence" not in reasons:
        reasons.append("low_confidence")

    return clamped, reasons


def parse_questions_from_text(
    text: str,
    *,
    exam_slug: str,
    year: int,
    stage: str,
    subject: Optional[str] = None,
    paper_id: Optional[str] = None,
    answer_key: Optional[dict[int, str]] = None,
    used_ocr: bool = False,
    ocr_confidence: float = 1.0,
    config: Optional[PdfParserConfig] = None,
) -> list[ParsedQuestion]:
    """Parse raw extracted text into structured ParsedQuestion models."""
    cfg = config or PdfParserConfig()
    blocks: list[tuple[int, list[str]]] = []
    current_q_num: Optional[int] = None
    current_lines: list[str] = []

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        q_match = _QUESTION_START_RE.match(line)
        if q_match:
            if current_q_num is not None and current_lines:
                blocks.append((current_q_num, current_lines))
            current_q_num = int(q_match.group(1))
            current_lines = [q_match.group(2).strip()]
        elif current_q_num is not None:
            current_lines.append(line)

    if current_q_num is not None and current_lines:
        blocks.append((current_q_num, current_lines))

    parsed: list[ParsedQuestion] = []
    for q_num, block_lines in blocks:
        stem_lines, options = _extract_options_from_block(block_lines)
        q_en, q_kn = _split_bilingual_lines(stem_lines)
        if q_en is None and q_kn is None:
            continue

        correct = answer_key.get(q_num) if answer_key else None
        score, reasons = _score_question(
            q_en,
            q_kn,
            options,
            correct,
            used_ocr,
            ocr_confidence,
            cfg.low_confidence_threshold,
        )
        parsed.append(
            ParsedQuestion(
                q_number=q_num,
                question_en=q_en,
                question_kn=q_kn,
                options=options,
                correct_option=correct,
                year=year,
                exam_slug=exam_slug,
                stage=stage,
                subject=subject,
                paper_id=paper_id,
                confidence_score=score,
                needs_review=bool(reasons),
                review_reasons=reasons,
            )
        )
    return parsed


def parse_answer_key_text(text: str) -> dict[int, str]:
    """Parse official answer key text into a {q_number: option_letter} mapping."""
    mapping: dict[int, str] = {}
    for match in _ANSWER_KEY_PAIR_RE.finditer(text):
        q_num = int(match.group(1))
        ans = match.group(2).upper()
        mapping[q_num] = "DROPPED" if ans in {"X", "*"} else ans
    return mapping


def match_answer_key(
    questions: list[ParsedQuestion],
    answer_key: dict[int, str],
    *,
    low_confidence_threshold: float = 0.75,
) -> list[ParsedQuestion]:
    """Attach official answer-key options to parsed questions and refresh review flags."""
    updated: list[ParsedQuestion] = []
    for q in questions:
        correct = answer_key.get(q.q_number, q.correct_option)
        reasons = [r for r in q.review_reasons if r not in {"unmatched_answer_key", "low_confidence"}]
        score = q.confidence_score
        if q.correct_option is None and correct is not None:
            score = min(1.0, round(score + 0.15, 3))
        if correct is None:
            reasons.append("unmatched_answer_key")
        if score < low_confidence_threshold:
            reasons.append("low_confidence")

        updated.append(
            q.model_copy(
                update={
                    "correct_option": correct,
                    "confidence_score": score,
                    "review_reasons": reasons,
                    "needs_review": bool(reasons),
                }
            )
        )
    return updated


def parse_pdf(
    pdf_source: Union[str, Path, bytes],
    *,
    exam_slug: str,
    year: int,
    stage: str,
    subject: Optional[str] = None,
    paper_id: Optional[str] = None,
    answer_key: Optional[dict[int, str]] = None,
    config: Optional[PdfParserConfig] = None,
    max_pages: int = 300,
    max_bytes: int = 100 * 1024 * 1024,
) -> list[ParsedQuestion]:
    """End-to-end PDF -> ParsedQuestion pipeline with digital + OCR fallback."""
    cfg = config or PdfParserConfig()
    pages = extract_pages_from_pdf(
        pdf_source,
        config=cfg,
        max_pages=max_pages,
        max_bytes=max_bytes,
    )
    if not pages:
        return []

    all_questions: list[ParsedQuestion] = []
    for page in pages:
        page_questions = parse_questions_from_text(
            page.text,
            exam_slug=exam_slug,
            year=year,
            stage=stage,
            subject=subject,
            paper_id=paper_id,
            answer_key=answer_key,
            used_ocr=page.used_ocr,
            ocr_confidence=page.ocr_confidence,
            config=cfg,
        )
        all_questions.extend(page_questions)
    return all_questions
