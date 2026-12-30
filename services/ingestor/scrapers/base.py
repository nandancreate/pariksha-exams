"""Shared base scraper, polite rate limiter, URL registry, and safe link extraction."""

from __future__ import annotations

import re
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date, datetime
from typing import Callable, Optional
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

from models import BoardName, DocType, ExamCycleUpdate, ExamStage, PyqLink

DEFAULT_USER_AGENT = (
    "ExamsTrackerBot/0.1 (+https://github.com/govt-exam-tracker; non-commercial educational archive)"
)

_UNSAFE_SCHEMES = ("javascript:", "mailto:", "tel:", "data:", "vbscript:")
_YEAR_RE = re.compile(r"\b(20[1-3]\d)\b")
_DATE_PATTERNS = (
    ("%d-%m-%Y", re.compile(r"\b(\d{2}-\d{2}-\d{4})\b")),
    ("%d/%m/%Y", re.compile(r"\b(\d{2}/\d{2}/\d{4})\b")),
    ("%Y-%m-%d", re.compile(r"\b(\d{4}-\d{2}-\d{2})\b")),
)


@dataclass(frozen=True)
class PortalRegistryEntry:
    """Official portal URLs and allowed hostnames for an exam board."""

    board: BoardName
    allowed_domains: tuple[str, ...]
    notifications_url: str
    pyq_url: str


@dataclass(frozen=True)
class ExtractedLink:
    """Sanitized link extracted from an official portal page."""

    text: str
    url: str
    is_pdf: bool


class RateLimiter:
    """Simple polite rate limiter enforcing a minimum delay between requests."""

    def __init__(
        self,
        min_interval_seconds: float = 1.5,
        *,
        clock: Callable[[], float] = time.monotonic,
        sleep_fn: Callable[[float], None] = time.sleep,
    ) -> None:
        if min_interval_seconds < 0:
            raise ValueError("min_interval_seconds must be non-negative")
        self.min_interval_seconds = min_interval_seconds
        self._clock = clock
        self._sleep = sleep_fn
        self._last_request_at: Optional[float] = None

    def wait(self) -> float:
        """Sleep if needed so consecutive requests respect min_interval_seconds."""
        now = self._clock()
        slept = 0.0
        if self._last_request_at is not None:
            elapsed = now - self._last_request_at
            remaining = self.min_interval_seconds - elapsed
            if remaining > 0:
                self._sleep(remaining)
                slept = remaining
                now = self._clock()
        self._last_request_at = now
        return slept


def is_official_url(url: str, allowed_domains: tuple[str, ...]) -> bool:
    """Return True only when url uses http(s) and belongs to an allowed official domain."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"}:
        return False
    host = (parsed.hostname or "").lower()
    if not host:
        return False
    for domain in allowed_domains:
        d = domain.lower().lstrip(".")
        if host == d or host.endswith(f".{d}"):
            return True
    return False


def extract_links(
    html: str,
    base_url: str,
    allowed_domains: tuple[str, ...],
    *,
    pdf_only: bool = False,
) -> list[ExtractedLink]:
    """Safely extract and resolve links from HTML, filtering to official domains."""
    soup = BeautifulSoup(html, "html.parser")
    seen: set[tuple[str, str]] = set()
    results: list[ExtractedLink] = []

    for tag in soup.find_all("a", href=True):
        raw_href = str(tag["href"]).strip()
        if not raw_href or raw_href.startswith("#"):
            continue
        if raw_href.lower().startswith(_UNSAFE_SCHEMES):
            continue

        abs_url = urljoin(base_url, raw_href)
        if not is_official_url(abs_url, allowed_domains):
            continue

        parsed = urlparse(abs_url)
        is_pdf = parsed.path.lower().endswith(".pdf") or ".pdf" in parsed.query.lower()
        if pdf_only and not is_pdf:
            continue

        text = " ".join(tag.get_text(" ", strip=True).split())
        if not text:
            text = parsed.path.rsplit("/", 1)[-1] or abs_url

        key = (abs_url, text)
        if key in seen:
            continue
        seen.add(key)
        results.append(ExtractedLink(text=text, url=abs_url, is_pdf=is_pdf))

    return results


def extract_year(text: str, default_year: Optional[int] = None) -> int:
    """Extract a 4-digit exam year (2010-2039) from text, or fallback to current/default year."""
    match = _YEAR_RE.search(text)
    if match:
        return int(match.group(1))
    return default_year or date.today().year


def extract_date(text: str) -> Optional[date]:
    """Extract the first recognizable calendar date from a notification snippet."""
    for fmt, pattern in _DATE_PATTERNS:
        match = pattern.search(text)
        if match:
            try:
                return datetime.strptime(match.group(1), fmt).date()
            except ValueError:
                continue
    return None


def infer_stage(text: str) -> ExamStage:
    """Infer canonical ExamStage from an official notification title."""
    lower = text.lower()
    if any(k in lower for k in ("final result", "selection list", "result", "merit list")):
        return ExamStage.RESULT
    if any(k in lower for k in ("answer key", "key answer", "provisional key", "final key")):
        return ExamStage.ANSWER_KEY
    if any(k in lower for k in ("admit card", "hall ticket", "e-admit", "admission ticket")):
        return ExamStage.ADMIT_CARD
    if any(k in lower for k in ("exam date", "time table", "timetable", "schedule of exam")):
        return ExamStage.EXAM_DATE
    if any(k in lower for k in ("apply online", "application open", "online application")):
        return ExamStage.APPLICATION_OPEN
    if any(k in lower for k in ("notification", "recruitment", "advt", "advertisement", "corrigendum")):
        return ExamStage.NOTIFICATION_OUT
    return ExamStage.UPCOMING


def infer_doc_type(text: str) -> DocType:
    """Infer document category from link text."""
    lower = text.lower()
    if any(k in lower for k in ("answer key", "key answer", "final key", "provisional key")):
        return "answer_key"
    if any(k in lower for k in ("question paper", "pyq", "previous year", "paper-", "paper ")):
        return "question_paper"
    if any(k in lower for k in ("notification", "advt", "advertisement", "circular")):
        return "notification"
    return "other"


def match_exam_slug(
    text: str,
    keyword_map: tuple[tuple[tuple[str, ...], str], ...],
    default_slug: str,
) -> str:
    """Match the first exam slug whose keywords appear in text."""
    lower = text.lower()
    for keywords, slug in keyword_map:
        if any(kw in lower for kw in keywords):
            return slug
    return default_slug


class BaseScraper(ABC):
    """Abstract base adapter for official government exam portals."""

    registry: PortalRegistryEntry
    exam_keywords: tuple[tuple[tuple[str, ...], str], ...] = ()
    default_exam_slug: str = "general"

    def __init__(
        self,
        *,
        client: Optional[httpx.Client] = None,
        rate_limiter: Optional[RateLimiter] = None,
        timeout: float = 20.0,
    ) -> None:
        self._owns_client = client is None
        self.client = client or httpx.Client(
            timeout=timeout,
            headers={"User-Agent": DEFAULT_USER_AGENT},
            follow_redirects=False,
        )
        self.rate_limiter = rate_limiter or RateLimiter(min_interval_seconds=1.5)

    def close(self) -> None:
        """Close the underlying HTTP client if owned by this scraper."""
        if self._owns_client:
            self.client.close()

    def __enter__(self) -> "BaseScraper":
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def fetch_html(self, url: str) -> str:
        """Fetch HTML from an allowlisted official URL with polite rate limiting."""
        if not is_official_url(url, self.registry.allowed_domains):
            raise ValueError(f"Refusing to fetch non-official URL for {self.registry.board}: {url}")
        self.rate_limiter.wait()
        response = self.client.get(url)
        response.raise_for_status()
        return response.text

    def fetch_updates(self) -> list[ExamCycleUpdate]:
        """Fetch and parse exam cycle notifications from the board's official portal."""
        html = self.fetch_html(self.registry.notifications_url)
        return self.parse_notifications(html, self.registry.notifications_url)

    def fetch_pyq_links(self) -> list[PyqLink]:
        """Fetch and parse PYQ / answer-key PDF links from the board's official portal."""
        html = self.fetch_html(self.registry.pyq_url)
        return self.parse_pyq_links(html, self.registry.pyq_url)

    def parse_notifications(self, html: str, source_url: str) -> list[ExamCycleUpdate]:
        """Parse notification HTML into normalized ExamCycleUpdate records."""
        links = extract_links(html, source_url, self.registry.allowed_domains)
        updates: list[ExamCycleUpdate] = []
        for link in links:
            stage = infer_stage(link.text)
            updates.append(
                ExamCycleUpdate(
                    exam_slug=match_exam_slug(link.text, self.exam_keywords, self.default_exam_slug),
                    board=self.registry.board,
                    year=extract_year(link.text),
                    status=stage,
                    title=link.text,
                    notification_date=extract_date(link.text),
                    notification_pdf_url=link.url if link.is_pdf and stage != ExamStage.ANSWER_KEY else None,
                    answer_key_url=link.url if link.is_pdf and stage == ExamStage.ANSWER_KEY else None,
                    source_url=source_url,
                )
            )
        return updates

    def parse_pyq_links(self, html: str, source_url: str) -> list[PyqLink]:
        """Parse PYQ archive HTML into normalized PyqLink records."""
        links = extract_links(html, source_url, self.registry.allowed_domains, pdf_only=True)
        results: list[PyqLink] = []
        for link in links:
            doc_type = infer_doc_type(link.text)
            results.append(
                PyqLink(
                    title=link.text,
                    url=link.url,
                    doc_type=doc_type if doc_type != "other" else "question_paper",
                    board=self.registry.board,
                    exam_slug=match_exam_slug(link.text, self.exam_keywords, self.default_exam_slug),
                    year=extract_year(link.text),
                )
            )
        return results
