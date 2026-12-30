"""Unit tests for cli.py subcommands (scrape, parse, push-db)."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import MagicMock, patch

import fitz  # PyMuPDF

import cli
from models import ExamCycleUpdate, ExamStage, PyqLink
from scripts.make_sample_pdf import generate_sample_fixtures


def test_cli_scrape_subcommand_outputs_json(tmp_path: Path, capsys: object) -> None:
    fake_scraper = MagicMock()
    fake_scraper.__enter__.return_value = fake_scraper
    fake_scraper.__exit__.return_value = None
    fake_scraper.fetch_updates.return_value = [
        ExamCycleUpdate(
            exam_slug="kpsc-kas",
            board="KPSC",
            year=2025,
            status=ExamStage.NOTIFICATION_OUT,
            title="KPSC KAS 2025 Notification",
            source_url="https://kpsc.kar.nic.in/notification.html",
        )
    ]
    fake_scraper.fetch_pyq_links.return_value = [
        PyqLink(
            title="KPSC KAS Prelims 2024",
            url="https://kpsc.kar.nic.in/kas2024.pdf",
            board="KPSC",
            year=2024,
        )
    ]

    out_file = tmp_path / "scraped.json"
    with patch.dict(cli.SCRAPER_REGISTRY, {"KPSC": lambda: fake_scraper}, clear=True):
        code = cli.main(["scrape", "--board", "KPSC", "--output", str(out_file)])

    assert code == 0
    data = json.loads(out_file.read_text(encoding="utf-8"))
    assert len(data["updates"]) == 1
    assert data["updates"][0]["exam_slug"] == "kpsc-kas"
    assert len(data["pyq_links"]) == 1
    assert data["errors"] == []


def test_cli_parse_subcommand_with_pdf_and_answer_key(tmp_path: Path) -> None:
    pdf_path = tmp_path / "sample.pdf"
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text(
        (50, 60),
        (
            "1. Which river flows through Mysuru district in Karnataka?\n"
            "(A) Godavari  (B) Kaveri  (C) Narmada  (D) Tapi\n"
        ),
        fontsize=11,
    )
    doc.save(str(pdf_path))
    doc.close()

    key_path = tmp_path / "key.txt"
    key_path.write_text("1. B\n", encoding="utf-8")

    out_path = tmp_path / "parsed.json"
    code = cli.main(
        [
            "parse",
            "--pdf",
            str(pdf_path),
            "--exam-slug",
            "kpsc-kas",
            "--year",
            "2024",
            "--stage",
            "Prelims",
            "--answer-key",
            str(key_path),
            "--output",
            str(out_path),
        ]
    )

    assert code == 0
    data = json.loads(out_path.read_text(encoding="utf-8"))
    assert data["total"] == 1
    assert data["needs_review"] == 0
    assert data["questions"][0]["correct_option"] == "B"


def test_cli_push_db_dry_run_when_database_url_unset(tmp_path: Path, monkeypatch: object, capsys: object) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)  # type: ignore[attr-defined]
    in_file = tmp_path / "payload.json"
    in_file.write_text(
        json.dumps(
            {
                "updates": [{"exam_slug": "kpsc-kas", "year": 2025, "status": "Notification Out"}],
                "questions": [{"q_number": 1, "question_en": "Sample?", "paper_id": 1}],
            }
        ),
        encoding="utf-8",
    )

    code = cli.main(["push-db", "--input", str(in_file)])
    assert code == 0
    captured = json.loads(capsys.readouterr().out)  # type: ignore[attr-defined]
    assert captured["mode"] == "dry-run"
    assert captured["updates_count"] == 1
    assert captured["questions_count"] == 1


def test_cli_push_db_applies_sql_with_mocked_connection() -> None:
    mock_cursor = MagicMock()
    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

    result = cli.run_push_db(
        {
            "updates": [{"exam_slug": "upsc-cse", "year": 2025, "status": "Notification Out"}],
            "questions": [
                {
                    "paper_id": 7,
                    "q_number": 1,
                    "question_en": "Sample question?",
                    "options": [{"label": "A", "text_en": "One"}],
                    "correct_option": "A",
                    "needs_review": False,
                }
            ],
        },
        database_url="postgresql://user:pass@localhost:5432/exams",
        connect_fn=lambda _url: mock_conn,
    )

    assert result["mode"] == "applied"
    assert result["updates_upserted"] == 1
    assert result["questions_upserted"] == 1
    assert mock_cursor.execute.call_count == 2
    mock_conn.commit.assert_called_once()
    mock_conn.close.assert_called_once()


def test_end_to_end_make_sample_pdf_parse_and_push_db_dry_run(
    tmp_path: Path, monkeypatch: object, capsys: object
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)  # type: ignore[attr-defined]
    pdf_path, key_json_path, key_txt_path = generate_sample_fixtures(tmp_path / "samples")
    assert pdf_path.exists()
    assert key_json_path.exists()
    assert key_txt_path.exists()

    parsed_out = tmp_path / "parsed.json"
    parse_code = cli.main(
        [
            "parse",
            "--pdf",
            str(pdf_path),
            "--exam-slug",
            "kpsc-kas",
            "--year",
            "2024",
            "--stage",
            "Prelims",
            "--subject",
            "General Studies",
            "--answer-key",
            str(key_txt_path),
            "--output",
            str(parsed_out),
        ]
    )
    assert parse_code == 0

    parsed_data = json.loads(parsed_out.read_text(encoding="utf-8"))
    assert parsed_data["total"] == 3
    assert parsed_data["needs_review"] == 0
    assert [q["correct_option"] for q in parsed_data["questions"]] == ["A", "B", "C"]

    push_code = cli.main(["push-db", "--input", str(parsed_out), "--dry-run"])
    assert push_code == 0
    summary = json.loads(capsys.readouterr().out)  # type: ignore[attr-defined]
    assert summary["mode"] == "dry-run"
    assert summary["questions_count"] == 3


def test_cli_check_db_dry_run_when_database_url_unset(
    monkeypatch: object, capsys: object
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)  # type: ignore[attr-defined]
    code = cli.main(["check-db"])
    assert code == 0
    out = json.loads(capsys.readouterr().out)  # type: ignore[attr-defined]
    assert out["ready"] is False
    assert out["mode"] == "dry-run"
    assert out["database_configured"] is False
    assert "exams" in out["missing_tables"]


def test_run_check_db_ready_with_mocked_connection() -> None:
    mock_cursor = MagicMock()
    mock_cursor.fetchall.return_value = [
        ("exams",),
        ("exam_cycles",),
        ("pyq_papers",),
        ("questions",),
    ]
    mock_cursor.fetchone.return_value = (12,)
    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

    result = cli.run_check_db(
        database_url="postgresql://user:pass@ep-demo.neon.tech/exams?sslmode=require",
        connect_fn=lambda _url: mock_conn,
    )

    assert result["ready"] is True
    assert result["mode"] == "live"
    assert result["missing_tables"] == []
    assert result["exam_count"] == 12
    mock_conn.close.assert_called_once()


def test_run_push_db_resolves_paper_id_and_defaults_subject_and_key() -> None:
    mock_cursor = MagicMock()
    mock_cursor.fetchone.return_value = (42,)
    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

    result = cli.run_push_db(
        {
            "exam_slug": "kpsc-kas",
            "year": 2024,
            "stage": "Prelims",
            "questions": [
                {
                    "q_number": 1,
                    "question_en": "Unverified question without subject or answer key",
                    "options": [],
                    "correct_option": None,
                    "subject": None,
                    "needs_review": True,
                }
            ],
        },
        database_url="postgresql://user:pass@localhost:5432/exams",
        connect_fn=lambda _url: mock_conn,
    )

    assert result["mode"] == "applied"
    assert result["questions_upserted"] == 1
    mock_conn.commit.assert_called_once()
    mock_conn.close.assert_called_once()


def test_run_push_db_normalizes_option_labels_to_keys_and_resolves_per_question_paper() -> None:
    mock_cursor = MagicMock()
    mock_cursor.fetchone.return_value = (77,)
    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

    result = cli.run_push_db(
        {
            "questions": [
                {
                    "exam_slug": "kpsc-kas",
                    "year": 2024,
                    "stage": "Prelims",
                    "q_number": 1,
                    "question_en": "Which river flows through Hampi?",
                    "options": [
                        {"label": "A", "text_en": "Tungabhadra", "text_kn": "ತುಂಗಭದ್ರಾ"},
                        {"label": "B", "text_en": "Kaveri", "text_kn": None},
                    ],
                    "correct_option": "A",
                    "subject": "Geography",
                    "needs_review": False,
                }
            ],
        },
        database_url="postgresql://user:pass@localhost:5432/exams",
        connect_fn=lambda _url: mock_conn,
    )

    assert result["mode"] == "applied"
    assert result["questions_upserted"] == 1
    insert_call_args = mock_cursor.execute.call_args_list[-1][0][1]
    options_json = json.loads(insert_call_args[4])
    assert options_json[0]["key"] == "A"
    assert "label" not in options_json[0]
    assert options_json[0]["text_kn"] == "ತುಂಗಭದ್ರಾ"
    assert options_json[1]["key"] == "B"
    mock_conn.commit.assert_called_once()
    mock_conn.close.assert_called_once()
