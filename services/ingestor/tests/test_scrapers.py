"""Unit tests for scraper adapters, rate limiting, and safe link extraction."""

from __future__ import annotations

import httpx
import pytest

from models import ExamStage
from scrapers import KeaScraper, KpscScraper, RateLimiter, SscScraper, UpscScraper, extract_links, is_official_url


def test_rate_limiter_enforces_minimum_delay() -> None:
    now = 100.0
    sleeps: list[float] = []

    def fake_clock() -> float:
        return now

    def fake_sleep(seconds: float) -> None:
        nonlocal now
        sleeps.append(seconds)
        now += seconds

    limiter = RateLimiter(min_interval_seconds=2.0, clock=fake_clock, sleep_fn=fake_sleep)
    assert limiter.wait() == 0.0
    now += 0.5
    slept = limiter.wait()
    assert slept == pytest.approx(1.5)
    assert sleeps == [pytest.approx(1.5)]


def test_is_official_url_and_extract_links_filters_unsafe_and_external() -> None:
    html = """
    <html><body>
      <a href="/docs/kas-2025.pdf">KAS 2025 Notification</a>
      <a href="https://sub.kpsc.kar.nic.in/key.pdf">KAS Answer Key 2025</a>
      <a href="https://evil.example.com/phish.pdf">External Phish</a>
      <a href="javascript:void(0)">JS Link</a>
      <a href="mailto:help@kpsc.kar.nic.in">Email</a>
      <a href="#top">Anchor</a>
    </body></html>
    """
    assert is_official_url("https://kpsc.kar.nic.in/test.pdf", ("kpsc.kar.nic.in",)) is True
    assert is_official_url("https://evil.com/test.pdf", ("kpsc.kar.nic.in",)) is False

    links = extract_links(html, "https://kpsc.kar.nic.in/index.html", ("kpsc.kar.nic.in",))
    assert len(links) == 2
    assert links[0].url == "https://kpsc.kar.nic.in/docs/kas-2025.pdf"
    assert links[0].is_pdf is True
    assert links[1].url == "https://sub.kpsc.kar.nic.in/key.pdf"


def test_kpsc_scraper_fetch_updates_and_pyqs_with_mock_transport() -> None:
    notif_html = """
    <ul>
      <li><a href="/pdf/kas_notif_2025.pdf">KAS Gazetted Probationers Notification 2025 (15-02-2025)</a></li>
      <li><a href="/pdf/fda_key_2024.pdf">FDA Final Answer Key 2024</a></li>
    </ul>
    """
    pyq_html = """
    <ul>
      <li><a href="/pyq/kas_prelims_2024.pdf">KAS Prelims Question Paper 2024</a></li>
    </ul>
    """

    def handler(request: httpx.Request) -> httpx.Response:
        if "notification" in str(request.url):
            return httpx.Response(200, text=notif_html)
        return httpx.Response(200, text=pyq_html)

    client = httpx.Client(transport=httpx.MockTransport(handler))
    limiter = RateLimiter(min_interval_seconds=0.0)
    with KpscScraper(client=client, rate_limiter=limiter) as scraper:
        updates = scraper.fetch_updates()
        pyqs = scraper.fetch_pyq_links()

    assert len(updates) == 2
    assert updates[0].exam_slug == "kpsc-kas"
    assert updates[0].year == 2025
    assert updates[0].status == ExamStage.NOTIFICATION_OUT
    assert updates[0].notification_pdf_url == "https://kpsc.kar.nic.in/pdf/kas_notif_2025.pdf"
    assert updates[1].exam_slug == "kpsc-fda"
    assert updates[1].status == ExamStage.ANSWER_KEY
    assert updates[1].answer_key_url == "https://kpsc.kar.nic.in/pdf/fda_key_2024.pdf"

    assert len(pyqs) == 1
    assert pyqs[0].exam_slug == "kpsc-kas"
    assert pyqs[0].doc_type == "question_paper"


def test_kea_upsc_ssc_scrapers_parse_html_correctly() -> None:
    limiter = RateLimiter(min_interval_seconds=0.0)

    kea_html = '<a href="/kea/pdo_2024_admit.pdf">PDO Admit Card 2024</a>'
    kea_updates = KeaScraper(rate_limiter=limiter).parse_notifications(
        kea_html, "https://cetonline.karnataka.gov.in/kea/"
    )
    assert kea_updates[0].exam_slug == "kea-pdo"
    assert kea_updates[0].status == ExamStage.ADMIT_CARD

    upsc_html = '<a href="/sites/default/files/CSE_2024_GS1.pdf">Civil Services Prelims 2024 Question Paper</a>'
    upsc_pyqs = UpscScraper(rate_limiter=limiter).parse_pyq_links(
        upsc_html, "https://upsc.gov.in/examinations/previous-question-papers"
    )
    assert upsc_pyqs[0].exam_slug == "upsc-cse"
    assert upsc_pyqs[0].year == 2024

    ssc_html = '<a href="/uploads/cgl_2024_result.pdf">CGL Tier-1 Final Result 2024</a>'
    ssc_updates = SscScraper(rate_limiter=limiter).parse_notifications(
        ssc_html, "https://ssc.gov.in/home/notice-board"
    )
    assert ssc_updates[0].exam_slug == "ssc-cgl"
    assert ssc_updates[0].status == ExamStage.RESULT


def test_base_scraper_refuses_non_official_url() -> None:
    scraper = UpscScraper(rate_limiter=RateLimiter(min_interval_seconds=0.0))
    with pytest.raises(ValueError, match="non-official"):
        scraper.fetch_html("https://untrusted.example.org/upsc.html")
    scraper.close()
