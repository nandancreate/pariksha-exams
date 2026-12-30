"""CLI entrypoint for scraping official portals, parsing PYQ PDFs, and pushing to Postgres."""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any, Callable, Optional, Sequence

from parser.pdf_parser import extract_pages_from_pdf, parse_answer_key_text, parse_pdf
from scrapers import BaseScraper, KeaScraper, KpscScraper, SscScraper, UpscScraper

SCRAPER_REGISTRY: dict[str, type[BaseScraper]] = {
    "KPSC": KpscScraper,
    "KEA": KeaScraper,
    "UPSC": UpscScraper,
    "SSC": SscScraper,
}


def run_scrape(
    *,
    board: str = "all",
    kind: str = "both",
    scraper_factories: Optional[dict[str, Callable[[], BaseScraper]]] = None,
) -> dict[str, Any]:
    """Run selected official portal scrapers and return JSON-serializable results."""
    factories = scraper_factories or SCRAPER_REGISTRY
    selected_boards = list(factories.keys()) if board.upper() == "ALL" else [board.upper()]

    updates: list[dict[str, Any]] = []
    pyq_links: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []

    for b in selected_boards:
        if b not in factories:
            raise ValueError(f"Unsupported board {b!r}. Expected one of {sorted(factories)} or 'all'.")
        with factories[b]() as scraper:
            try:
                if kind in {"updates", "both"}:
                    updates.extend(u.model_dump(mode="json") for u in scraper.fetch_updates())
                if kind in {"pyqs", "both"}:
                    pyq_links.extend(p.model_dump(mode="json") for p in scraper.fetch_pyq_links())
            except Exception as exc:
                errors.append({"board": b, "error": str(exc)})

    return {
        "boards": selected_boards,
        "updates": updates,
        "pyq_links": pyq_links,
        "errors": errors,
    }


def _load_answer_key(path: Optional[str]) -> Optional[dict[int, str]]:
    if not path:
        return None
    p = Path(path)
    if p.suffix.lower() == ".pdf":
        pages = extract_pages_from_pdf(p)
        text = "\n".join(page.text for page in pages)
    else:
        text = p.read_text(encoding="utf-8")
    return parse_answer_key_text(text)


def run_parse(
    *,
    pdf_path: str,
    exam_slug: str,
    year: int,
    stage: str,
    subject: Optional[str] = None,
    paper_id: Optional[str] = None,
    answer_key_path: Optional[str] = None,
) -> dict[str, Any]:
    """Parse a question paper PDF + optional answer key into structured JSON."""
    answer_key = _load_answer_key(answer_key_path)
    questions = parse_pdf(
        Path(pdf_path),
        exam_slug=exam_slug,
        year=year,
        stage=stage,
        subject=subject,
        paper_id=paper_id,
        answer_key=answer_key,
    )
    needs_review_count = sum(1 for q in questions if q.needs_review)
    return {
        "exam_slug": exam_slug,
        "year": year,
        "stage": stage,
        "total": len(questions),
        "needs_review": needs_review_count,
        "questions": [q.model_dump(mode="json") for q in questions],
    }


def _default_pg_connect(database_url: str) -> Any:
    """Open a Postgres connection using psycopg (v3) or psycopg2 if installed."""
    try:
        import psycopg  # type: ignore[import-not-found]

        return psycopg.connect(database_url)
    except ImportError:
        pass
    try:
        import psycopg2  # type: ignore[import-not-found]

        return psycopg2.connect(database_url)
    except ImportError as exc:
        raise RuntimeError(
            "No Postgres driver installed (install psycopg or psycopg2, or run with --dry-run)."
        ) from exc


REQUIRED_DB_TABLES = ("exams", "exam_cycles", "pyq_papers", "questions")


def run_check_db(
    *,
    database_url: Optional[str] = None,
    connect_fn: Optional[Callable[[str], Any]] = None,
) -> dict[str, Any]:
    """Verify Postgres connectivity and required schema tables for Neon/Supabase/local DBs."""
    resolved_url = database_url if database_url is not None else os.environ.get("DATABASE_URL")
    if not resolved_url or not resolved_url.strip():
        return {
            "ready": False,
            "mode": "dry-run",
            "database_configured": False,
            "missing_tables": list(REQUIRED_DB_TABLES),
            "message": "DATABASE_URL is not set. Set DATABASE_URL to enable live Postgres sync.",
        }

    connector = connect_fn or _default_pg_connect
    conn = connector(resolved_url.strip())
    existing_tables: set[str] = set()
    exam_count = 0

    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                """
            )
            for row in cur.fetchall():
                if row and row[0]:
                    existing_tables.add(str(row[0]))

            if "exams" in existing_tables:
                cur.execute("SELECT COUNT(*) FROM exams")
                count_row = cur.fetchone()
                exam_count = int(count_row[0]) if count_row else 0
    finally:
        conn.close()

    missing_tables = [t for t in REQUIRED_DB_TABLES if t not in existing_tables]
    return {
        "ready": len(missing_tables) == 0,
        "mode": "live",
        "database_configured": True,
        "existing_tables": sorted(existing_tables),
        "missing_tables": missing_tables,
        "exam_count": exam_count,
    }


def _normalize_options_for_db(raw_options: Any) -> list[dict[str, Any]]:
    """Normalize ParsedQuestion options ({label, text_en, text_kn}) to DB schema ({key, text_en, text_kn})."""
    if not isinstance(raw_options, list):
        return []
    normalized: list[dict[str, Any]] = []
    for opt in raw_options:
        if not isinstance(opt, dict):
            continue
        key = opt.get("key") or opt.get("label") or ""
        entry: dict[str, Any] = {
            "key": str(key).strip().upper(),
            "text_en": str(opt.get("text_en") or ""),
        }
        if opt.get("text_kn") is not None:
            entry["text_kn"] = opt.get("text_kn")
        normalized.append(entry)
    return normalized


def _resolve_or_create_paper_id(
    cur: Any,
    payload: dict[str, Any],
    raw_paper_id: Any,
    question: Optional[dict[str, Any]] = None,
) -> Optional[int]:
    if raw_paper_id is not None:
        try:
            pid = int(raw_paper_id)
            if pid > 0:
                return pid
        except (TypeError, ValueError):
            pass

    q_obj = question or {}
    exam_slug = payload.get("exam_slug") or q_obj.get("exam_slug")
    year = payload.get("year") or q_obj.get("year")
    stage = payload.get("stage") or q_obj.get("stage")
    if not exam_slug or not year or not stage:
        return None

    cur.execute(
        """
        SELECT p.id
        FROM pyq_papers p
        JOIN exams e ON e.id = p.exam_id
        WHERE e.slug = %s AND p.year = %s AND p.stage = %s
        LIMIT 1
        """,
        (exam_slug, year, stage),
    )
    row = cur.fetchone()
    if row and row[0]:
        return int(row[0])

    cur.execute(
        """
        INSERT INTO pyq_papers (exam_id, year, stage, language)
        SELECT id, %s, %s, %s
        FROM exams WHERE slug = %s
        RETURNING id
        """,
        (year, stage, payload.get("language") or "en", exam_slug),
    )
    created = cur.fetchone()
    return int(created[0]) if created and created[0] else None


def run_push_db(
    payload: dict[str, Any],
    *,
    database_url: Optional[str] = None,
    dry_run: bool = False,
    connect_fn: Optional[Callable[[str], Any]] = None,
) -> dict[str, Any]:
    """Upsert scraped updates or parsed questions into Postgres, or return a dry-run summary."""
    updates = payload.get("updates") or []
    questions = payload.get("questions") or []
    resolved_url = database_url if database_url is not None else os.environ.get("DATABASE_URL")

    if dry_run or not resolved_url:
        return {
            "mode": "dry-run",
            "database_configured": bool(resolved_url),
            "updates_count": len(updates),
            "questions_count": len(questions),
        }

    connector = connect_fn or _default_pg_connect
    conn = connector(resolved_url)
    updates_upserted = 0
    questions_upserted = 0

    try:
        with conn.cursor() as cur:
            for item in updates:
                cur.execute(
                    """
                    INSERT INTO exam_cycles (exam_id, year, status, notification_date, apply_start, apply_end, exam_date, notification_pdf_url)
                    SELECT id, %s, %s, %s, %s, %s, %s, %s
                    FROM exams WHERE slug = %s
                    ON CONFLICT (exam_id, year) DO UPDATE SET
                        status = EXCLUDED.status,
                        notification_date = COALESCE(EXCLUDED.notification_date, exam_cycles.notification_date),
                        apply_start = COALESCE(EXCLUDED.apply_start, exam_cycles.apply_start),
                        apply_end = COALESCE(EXCLUDED.apply_end, exam_cycles.apply_end),
                        exam_date = COALESCE(EXCLUDED.exam_date, exam_cycles.exam_date),
                        notification_pdf_url = COALESCE(EXCLUDED.notification_pdf_url, exam_cycles.notification_pdf_url)
                    """,
                    (
                        item.get("year"),
                        item.get("status"),
                        item.get("notification_date"),
                        item.get("apply_start"),
                        item.get("apply_end"),
                        item.get("exam_date"),
                        item.get("notification_pdf_url"),
                        item.get("exam_slug"),
                    ),
                )
                updates_upserted += 1

            paper_id_cache: dict[tuple[Any, Any, Any], int] = {}
            for q in questions:
                raw_paper_id = q.get("paper_id") or payload.get("paper_id")
                cache_key = (
                    payload.get("exam_slug") or q.get("exam_slug"),
                    payload.get("year") or q.get("year"),
                    payload.get("stage") or q.get("stage"),
                )
                if raw_paper_id is None and cache_key in paper_id_cache:
                    paper_id: Optional[int] = paper_id_cache[cache_key]
                else:
                    paper_id = _resolve_or_create_paper_id(cur, payload, raw_paper_id, q)
                    if paper_id is not None and raw_paper_id is None:
                        paper_id_cache[cache_key] = paper_id
                if paper_id is None:
                    continue

                subject = q.get("subject") or payload.get("subject") or "General"
                correct_option = q.get("correct_option") or ""
                normalized_options = _normalize_options_for_db(q.get("options", []))
                cur.execute(
                    """
                    INSERT INTO questions (paper_id, q_number, question_en, question_kn, options_json, correct_option, subject, verified)
                    VALUES (%s, %s, %s, %s, %s::jsonb, %s, %s, %s)
                    ON CONFLICT (paper_id, q_number) DO UPDATE SET
                        question_en = EXCLUDED.question_en,
                        question_kn = COALESCE(EXCLUDED.question_kn, questions.question_kn),
                        options_json = EXCLUDED.options_json,
                        correct_option = CASE WHEN EXCLUDED.correct_option <> '' THEN EXCLUDED.correct_option ELSE questions.correct_option END,
                        subject = EXCLUDED.subject
                    """,
                    (
                        paper_id,
                        q.get("q_number"),
                        q.get("question_en") or "",
                        q.get("question_kn"),
                        json.dumps(normalized_options),
                        correct_option,
                        subject,
                        not bool(q.get("needs_review", False)),
                    ),
                )
                questions_upserted += 1
        conn.commit()
    finally:
        conn.close()

    return {
        "mode": "applied",
        "updates_upserted": updates_upserted,
        "questions_upserted": questions_upserted,
    }


def _write_output(data: dict[str, Any], output_path: Optional[str]) -> None:
    rendered = json.dumps(data, indent=2, ensure_ascii=False)
    if output_path:
        Path(output_path).write_text(rendered, encoding="utf-8")
    else:
        print(rendered)


def build_parser() -> argparse.ArgumentParser:
    """Construct the ingestor CLI argument parser."""
    parser = argparse.ArgumentParser(
        prog="exams-ingestor",
        description="PYQ & exam notification scraper, PDF/OCR parser, and Postgres pusher.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    scrape_p = sub.add_parser("scrape", help="Scrape official exam portals (KPSC, KEA, UPSC, SSC).")
    scrape_p.add_argument("--board", default="all", help="Board name (KPSC, KEA, UPSC, SSC, or all).")
    scrape_p.add_argument("--kind", choices=("updates", "pyqs", "both"), default="both")
    scrape_p.add_argument("--output", help="Optional path to write JSON output.")

    parse_p = sub.add_parser("parse", help="Parse a PYQ PDF with PyMuPDF + Tesseract OCR fallback.")
    parse_p.add_argument("--pdf", required=True, help="Path to the question paper PDF.")
    parse_p.add_argument("--exam-slug", required=True, help="Canonical exam slug (e.g. kpsc-kas).")
    parse_p.add_argument("--year", type=int, required=True, help="Exam year (e.g. 2024).")
    parse_p.add_argument("--stage", required=True, help="Exam stage (e.g. Prelims, Tier-1).")
    parse_p.add_argument("--subject", help="Optional subject label.")
    parse_p.add_argument("--paper-id", help="Optional paper_id reference.")
    parse_p.add_argument("--answer-key", help="Optional path to answer key (.txt or .pdf).")
    parse_p.add_argument("--output", help="Optional path to write JSON output.")

    push_p = sub.add_parser("push-db", help="Upsert parsed JSON into Postgres or dry-run.")
    push_p.add_argument("--input", required=True, help="Path to JSON file from scrape or parse.")
    push_p.add_argument("--database-url", help="Postgres URL (defaults to DATABASE_URL env var).")
    push_p.add_argument("--dry-run", action="store_true", help="Print summary without writing to DB.")

    check_p = sub.add_parser("check-db", help="Verify Postgres connectivity and schema readiness.")
    check_p.add_argument("--database-url", help="Postgres URL (defaults to DATABASE_URL env var).")

    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    """CLI entrypoint."""
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "scrape":
        result = run_scrape(board=args.board, kind=args.kind)
        _write_output(result, args.output)
        return 0

    if args.command == "parse":
        result = run_parse(
            pdf_path=args.pdf,
            exam_slug=args.exam_slug,
            year=args.year,
            stage=args.stage,
            subject=args.subject,
            paper_id=args.paper_id,
            answer_key_path=args.answer_key,
        )
        _write_output(result, args.output)
        return 0

    if args.command == "push-db":
        payload = json.loads(Path(args.input).read_text(encoding="utf-8"))
        result = run_push_db(payload, database_url=args.database_url, dry_run=args.dry_run)
        _write_output(result, None)
        return 0

    if args.command == "check-db":
        result = run_check_db(database_url=args.database_url)
        _write_output(result, None)
        return 0 if result.get("ready") or result.get("mode") == "dry-run" else 1

    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())
