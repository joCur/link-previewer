import json
import hashlib
import ipaddress
import socket
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import MetadataCache
from app.schemas.metadata import (
    MetadataResponse,
    OpenGraphData,
    TwitterCardData,
    StandardMetadata,
)

settings = get_settings()

# Private IP ranges to block (SSRF protection)
PRIVATE_IP_RANGES = [
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
]


class MetadataExtractor:
    def __init__(self, db: Session):
        self.db = db

    @staticmethod
    def _hash_url(url: str) -> str:
        return hashlib.sha256(url.encode()).hexdigest()

    @staticmethod
    def _is_url_safe(url: str) -> tuple[bool, str | None]:
        """Check if URL is safe to fetch (SSRF protection)."""
        try:
            parsed = urlparse(url)

            # Only allow http and https
            if parsed.scheme not in ("http", "https"):
                return False, "Only HTTP and HTTPS URLs are allowed"

            # Get hostname
            hostname = parsed.hostname
            if not hostname:
                return False, "Invalid URL"

            # Resolve hostname to IP
            try:
                ip_addresses = socket.getaddrinfo(hostname, None)
                for addr_info in ip_addresses:
                    ip = ipaddress.ip_address(addr_info[4][0])
                    for network in PRIVATE_IP_RANGES:
                        if ip in network:
                            return False, "Access to internal networks is not allowed"
            except socket.gaierror:
                return False, "Could not resolve hostname"

            return True, None
        except Exception:
            return False, "Invalid URL"

    def _get_cached(self, url: str) -> MetadataResponse | None:
        url_hash = self._hash_url(url)
        cached = self.db.query(MetadataCache).filter(
            MetadataCache.url_hash == url_hash,
            MetadataCache.expires_at > datetime.now(timezone.utc)
        ).first()

        if cached:
            data = json.loads(cached.metadata_json)
            return MetadataResponse(
                url=url,
                standard=StandardMetadata(**data.get("standard", {})),
                opengraph=OpenGraphData(**data.get("opengraph", {})),
                twitter=TwitterCardData(**data.get("twitter", {})),
                json_ld=data.get("json_ld"),
                custom=data.get("custom"),
                cached=True
            )
        return None

    def _save_cache(self, url: str, response: MetadataResponse) -> None:
        url_hash = self._hash_url(url)
        expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.cache_ttl_hours)

        # Remove old cache entry if exists
        self.db.query(MetadataCache).filter(
            MetadataCache.url_hash == url_hash
        ).delete()

        cache_data = {
            "standard": response.standard.model_dump(),
            "opengraph": response.opengraph.model_dump(),
            "twitter": response.twitter.model_dump(),
            "json_ld": response.json_ld,
            "custom": response.custom,
        }

        cache_entry = MetadataCache(
            url_hash=url_hash,
            url=url,
            metadata_json=json.dumps(cache_data),
            expires_at=expires_at
        )
        self.db.add(cache_entry)
        self.db.commit()

    @staticmethod
    def _get_meta_content(soup: BeautifulSoup, attrs: dict) -> str | None:
        tag = soup.find("meta", attrs=attrs)
        if tag:
            return tag.get("content")
        return None

    @staticmethod
    def _extract_standard_metadata(soup: BeautifulSoup, base_url: str) -> StandardMetadata:
        title = None
        title_tag = soup.find("title")
        if title_tag:
            title = title_tag.get_text(strip=True)

        description = MetadataExtractor._get_meta_content(soup, {"name": "description"})
        keywords = MetadataExtractor._get_meta_content(soup, {"name": "keywords"})
        author = MetadataExtractor._get_meta_content(soup, {"name": "author"})

        canonical = None
        canonical_tag = soup.find("link", rel="canonical")
        if canonical_tag:
            canonical = canonical_tag.get("href")

        favicon = None
        for rel in [["icon"], ["shortcut", "icon"], ["apple-touch-icon"]]:
            favicon_tag = soup.find("link", rel=rel)
            if favicon_tag:
                favicon_href = favicon_tag.get("href")
                if favicon_href:
                    favicon = urljoin(base_url, favicon_href)
                    break
        if not favicon:
            favicon = urljoin(base_url, "/favicon.ico")

        return StandardMetadata(
            title=title,
            description=description,
            keywords=keywords,
            author=author,
            canonical_url=canonical,
            favicon=favicon
        )

    @staticmethod
    def _extract_opengraph(soup: BeautifulSoup) -> OpenGraphData:
        return OpenGraphData(
            title=MetadataExtractor._get_meta_content(soup, {"property": "og:title"}),
            description=MetadataExtractor._get_meta_content(soup, {"property": "og:description"}),
            image=MetadataExtractor._get_meta_content(soup, {"property": "og:image"}),
            url=MetadataExtractor._get_meta_content(soup, {"property": "og:url"}),
            site_name=MetadataExtractor._get_meta_content(soup, {"property": "og:site_name"}),
            type=MetadataExtractor._get_meta_content(soup, {"property": "og:type"}),
        )

    @staticmethod
    def _extract_twitter(soup: BeautifulSoup) -> TwitterCardData:
        return TwitterCardData(
            card=MetadataExtractor._get_meta_content(soup, {"name": "twitter:card"}),
            title=MetadataExtractor._get_meta_content(soup, {"name": "twitter:title"}),
            description=MetadataExtractor._get_meta_content(soup, {"name": "twitter:description"}),
            image=MetadataExtractor._get_meta_content(soup, {"name": "twitter:image"}),
            site=MetadataExtractor._get_meta_content(soup, {"name": "twitter:site"}),
            creator=MetadataExtractor._get_meta_content(soup, {"name": "twitter:creator"}),
        )

    @staticmethod
    def _extract_json_ld(soup: BeautifulSoup) -> list[dict] | None:
        json_ld_scripts = soup.find_all("script", type="application/ld+json")
        if not json_ld_scripts:
            return None

        results = []
        for script in json_ld_scripts:
            try:
                data = json.loads(script.string)
                results.append(data)
            except (json.JSONDecodeError, TypeError):
                continue
        return results if results else None

    @staticmethod
    def _extract_custom(soup: BeautifulSoup, selectors: dict[str, str]) -> dict[str, str | None]:
        results = {}
        for field_name, selector in selectors.items():
            element = soup.select_one(selector)
            if element:
                results[field_name] = element.get_text(strip=True)
            else:
                results[field_name] = None
        return results

    async def extract(
        self,
        url: str,
        custom_selectors: dict[str, str] | None = None,
        include_json_ld: bool = True,
        skip_cache: bool = False
    ) -> MetadataResponse:
        # SSRF protection: validate URL before fetching
        is_safe, error_msg = self._is_url_safe(url)
        if not is_safe:
            return MetadataResponse(
                url=url,
                standard=StandardMetadata(),
                opengraph=OpenGraphData(),
                twitter=TwitterCardData(),
                error=error_msg
            )

        # Check cache first
        if not skip_cache:
            cached = self._get_cached(url)
            if cached:
                # Re-extract custom selectors if provided (they may differ from cached)
                if custom_selectors:
                    # Need to fetch fresh for custom selectors
                    pass
                else:
                    return cached

        try:
            async with httpx.AsyncClient(
                timeout=settings.request_timeout,
                follow_redirects=True,
                headers={
                    "User-Agent": "LinkPreviewerBot/1.0 (+https://github.com/link-previewer)"
                }
            ) as client:
                response = await client.get(url)
                response.raise_for_status()

                # Check content length
                content_length = response.headers.get("content-length")
                if content_length and int(content_length) > settings.max_content_length:
                    return MetadataResponse(
                        url=url,
                        standard=StandardMetadata(),
                        opengraph=OpenGraphData(),
                        twitter=TwitterCardData(),
                        error="Content too large"
                    )

                html = response.text
                soup = BeautifulSoup(html, "lxml")

                standard = self._extract_standard_metadata(soup, str(response.url))
                opengraph = self._extract_opengraph(soup)
                twitter = self._extract_twitter(soup)
                json_ld = self._extract_json_ld(soup) if include_json_ld else None
                custom = self._extract_custom(soup, custom_selectors) if custom_selectors else None

                result = MetadataResponse(
                    url=url,
                    standard=standard,
                    opengraph=opengraph,
                    twitter=twitter,
                    json_ld=json_ld,
                    custom=custom,
                    cached=False
                )

                # Save to cache (without custom selectors data for consistency)
                if not skip_cache:
                    cache_result = MetadataResponse(
                        url=url,
                        standard=standard,
                        opengraph=opengraph,
                        twitter=twitter,
                        json_ld=json_ld,
                        custom=None,
                        cached=False
                    )
                    self._save_cache(url, cache_result)

                return result

        except httpx.TimeoutException:
            return MetadataResponse(
                url=url,
                standard=StandardMetadata(),
                opengraph=OpenGraphData(),
                twitter=TwitterCardData(),
                error="Request timed out"
            )
        except httpx.HTTPStatusError as e:
            return MetadataResponse(
                url=url,
                standard=StandardMetadata(),
                opengraph=OpenGraphData(),
                twitter=TwitterCardData(),
                error=f"HTTP error: {e.response.status_code}"
            )
        except Exception as e:
            return MetadataResponse(
                url=url,
                standard=StandardMetadata(),
                opengraph=OpenGraphData(),
                twitter=TwitterCardData(),
                error=str(e)
            )
