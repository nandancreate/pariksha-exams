"""UPSC (Union Public Service Commission) official portal scraper."""

from __future__ import annotations

from scrapers.base import BaseScraper, PortalRegistryEntry

UPSC_REGISTRY = PortalRegistryEntry(
    board="UPSC",
    allowed_domains=("upsc.gov.in",),
    notifications_url="https://upsc.gov.in/examinations/active-exams",
    pyq_url="https://upsc.gov.in/examinations/previous-question-papers",
)


class UpscScraper(BaseScraper):
    """Adapter for https://upsc.gov.in."""

    registry = UPSC_REGISTRY
    default_exam_slug = "upsc-general"
    exam_keywords = (
        (("civil services", "cse", "ias", "prelims"), "upsc-cse"),
        (("combined defence", "cds"), "upsc-cds"),
        (("national defence academy", "nda"), "upsc-nda"),
        (("capf", "central armed police"), "upsc-capf"),
    )
