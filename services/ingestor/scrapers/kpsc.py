"""KPSC (Karnataka Public Service Commission) official portal scraper."""

from __future__ import annotations

from scrapers.base import BaseScraper, PortalRegistryEntry

KPSC_REGISTRY = PortalRegistryEntry(
    board="KPSC",
    allowed_domains=("kpsc.kar.nic.in",),
    notifications_url="https://kpsc.kar.nic.in/notification.html",
    pyq_url="https://kpsc.kar.nic.in/question_papers.html",
)


class KpscScraper(BaseScraper):
    """Adapter for https://kpsc.kar.nic.in."""

    registry = KPSC_REGISTRY
    default_exam_slug = "kpsc-general"
    exam_keywords = (
        (("kas", "gazetted probationers", "gazetted probationer"), "kpsc-kas"),
        (("fda", "first division assistant"), "kpsc-fda"),
        (("sda", "second division assistant"), "kpsc-sda"),
        (("group c", "group-c", "technical", "non-technical"), "kpsc-group-c"),
    )
