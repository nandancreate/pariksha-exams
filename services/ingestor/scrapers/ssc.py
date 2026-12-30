"""SSC (Staff Selection Commission) official portal scraper."""

from __future__ import annotations

from scrapers.base import BaseScraper, PortalRegistryEntry

SSC_REGISTRY = PortalRegistryEntry(
    board="SSC",
    allowed_domains=("ssc.gov.in", "ssc.nic.in"),
    notifications_url="https://ssc.gov.in/home/notice-board",
    pyq_url="https://ssc.gov.in/home/answer-key",
)


class SscScraper(BaseScraper):
    """Adapter for https://ssc.gov.in."""

    registry = SSC_REGISTRY
    default_exam_slug = "ssc-general"
    exam_keywords = (
        (("cgl", "combined graduate level"), "ssc-cgl"),
        (("chsl", "combined higher secondary"), "ssc-chsl"),
        (("mts", "multi tasking", "multi-tasking"), "ssc-mts"),
        (("gd", "constable gd"), "ssc-gd"),
    )
