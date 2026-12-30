"""Official portal scraper adapters for Karnataka and Central Govt exams."""

from scrapers.base import BaseScraper, ExtractedLink, PortalRegistryEntry, RateLimiter, extract_links, is_official_url
from scrapers.kea import KeaScraper
from scrapers.kpsc import KpscScraper
from scrapers.ssc import SscScraper
from scrapers.upsc import UpscScraper

__all__ = [
    "BaseScraper",
    "ExtractedLink",
    "KeaScraper",
    "KpscScraper",
    "PortalRegistryEntry",
    "RateLimiter",
    "SscScraper",
    "UpscScraper",
    "extract_links",
    "is_official_url",
]
