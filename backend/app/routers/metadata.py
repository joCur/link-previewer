from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.database import get_db
from app.schemas import MetadataRequest, MetadataResponse
from app.services.metadata_extractor import MetadataExtractor
from app.dependencies import get_api_key
from app.models import APIKey
from app.config import get_settings

settings = get_settings()
limiter = Limiter(key_func=get_remote_address)

router = APIRouter(prefix="/api/metadata", tags=["Metadata"])


def get_api_key_for_limit(request: Request) -> str:
    """Extract API key from request for rate limiting."""
    return request.headers.get("X-API-Key", get_remote_address(request))


@router.post(
    "",
    response_model=MetadataResponse,
    summary="Extract metadata from URL",
    description="""
Extract metadata from a given URL including OpenGraph tags, Twitter Cards,
standard meta tags, JSON-LD structured data, and custom CSS selectors.

**Authentication:** Requires a valid API key in the `X-API-Key` header.

**Rate Limit:** 100 requests per minute per API key.

**Caching:** Results are cached for 24 hours by default. Use `skip_cache: true` to fetch fresh data.
    """,
    responses={
        200: {"description": "Metadata successfully extracted"},
        401: {"description": "Invalid or missing API key"},
        429: {"description": "Rate limit exceeded"},
    }
)
@limiter.limit(f"{settings.rate_limit_per_minute}/minute", key_func=get_api_key_for_limit)
async def extract_metadata(
    request: Request,
    data: MetadataRequest,
    api_key: APIKey = Depends(get_api_key),
    db: Session = Depends(get_db)
):
    extractor = MetadataExtractor(db)
    return await extractor.extract(
        url=str(data.url),
        custom_selectors=data.custom_selectors,
        include_json_ld=data.include_json_ld,
        skip_cache=data.skip_cache
    )
