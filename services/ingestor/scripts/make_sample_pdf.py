"""Generate a realistic 3-question KPSC-style sample PDF and answer key in services/ingestor/samples/."""

from __future__ import annotations

import json
from pathlib import Path

import fitz  # PyMuPDF

DEFAULT_SAMPLES_DIR = Path(__file__).resolve().parent.parent / "samples"

SAMPLE_PDF_TEXT = """KPSC GAZETTED PROBATIONERS (KAS) PRELIMS - SAMPLE PAPER (2024)
General Studies Paper-1 | Time: 2 Hours | Max Marks: 200

1. Which Article of the Constitution of India provides for a State Finance Commission?
(A) Article 243-I
(B) Article 280
(C) Article 324
(D) Article 356

2. Who was the founder of the Vijayanagara Empire in 1336 CE?
(A) Krishnadevaraya
(B) Harihara I and Bukka Raya I
(C) Pulakeshin II
(D) Vishnuvardhana

3. The Krishna Raja Sagara (KRS) Dam in Karnataka is built across which river?
(A) Tungabhadra
(B) Krishna
(C) Kaveri
(D) Sharavathi
"""

SAMPLE_ANSWER_KEY: dict[int, str] = {
    1: "A",
    2: "B",
    3: "C",
}


def generate_sample_fixtures(output_dir: Path | None = None) -> tuple[Path, Path, Path]:
    """Create sample KPSC PDF, answer key JSON, and answer key TXT in output_dir."""
    target_dir = output_dir or DEFAULT_SAMPLES_DIR
    target_dir.mkdir(parents=True, exist_ok=True)

    pdf_path = target_dir / "kpsc_kas_2024_sample.pdf"
    key_json_path = target_dir / "kpsc_kas_2024_answer_key.json"
    key_txt_path = target_dir / "kpsc_kas_2024_answer_key.txt"

    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((48, 56), SAMPLE_PDF_TEXT, fontsize=11)
    doc.save(str(pdf_path))
    doc.close()

    key_json_path.write_text(
        json.dumps(
            {
                "exam_slug": "kpsc-kas",
                "year": 2024,
                "stage": "Prelims",
                "answers": {str(k): v for k, v in SAMPLE_ANSWER_KEY.items()},
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    key_txt_path.write_text(
        "\n".join(f"{q}. {ans}" for q, ans in SAMPLE_ANSWER_KEY.items()) + "\n",
        encoding="utf-8",
    )

    return pdf_path, key_json_path, key_txt_path


if __name__ == "__main__":
    pdf, key_json, key_txt = generate_sample_fixtures()
    print(f"Generated sample PDF: {pdf}")
    print(f"Generated answer key JSON: {key_json}")
    print(f"Generated answer key TXT: {key_txt}")
