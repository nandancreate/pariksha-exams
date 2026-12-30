"""KEA (Karnataka Examinations Authority) official portal scraper."""

from __future__ import annotations

from scrapers.base import BaseScraper, PortalRegistryEntry

KEA_REGISTRY = PortalRegistryEntry(
    board="KEA",
    allowed_domains=("cetonline.karnataka.gov.in", "kea.kar.nic.in"),
    notifications_url="https://cetonline.karnataka.gov.in/kea/",
    pyq_url="https://cetonline.karnataka.gov.in/kea/questionpapers",
)


class KeaScraper(BaseScraper):
    """Adapter for https://cetonline.karnataka.gov.in/kea/."""

    registry = KEA_REGISTRY
    default_exam_slug = "kea-general"
    exam_keywords = (
        (("pdo", "panchayat development officer"), "kea-pdo"),
        (("village accountant", "va ", "grama adalita"), "kea-va"),
        (("kset", "karnataka state eligibility"), "kea-kset"),
    )
