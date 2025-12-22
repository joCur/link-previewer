from pydantic import BaseModel, HttpUrl, Field


class MetadataRequest(BaseModel):
    url: HttpUrl = Field(
        ...,
        description="The URL to extract metadata from",
        examples=["https://github.com"]
    )
    custom_selectors: dict[str, str] | None = Field(
        default=None,
        description="Custom CSS selectors to extract specific elements. Keys are field names, values are CSS selectors.",
        examples=[{"price": ".product-price", "rating": "[data-rating]"}]
    )
    include_json_ld: bool = Field(
        default=True,
        description="Whether to extract JSON-LD structured data from the page"
    )
    skip_cache: bool = Field(
        default=False,
        description="Skip cached results and fetch fresh data from the URL"
    )

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "url": "https://github.com",
                    "include_json_ld": True,
                    "skip_cache": False
                },
                {
                    "url": "https://example.com/product",
                    "custom_selectors": {"price": ".price", "sku": "[data-sku]"},
                    "include_json_ld": True,
                    "skip_cache": False
                }
            ]
        }
    }


class OpenGraphData(BaseModel):
    title: str | None = Field(default=None, description="og:title - The title of the content")
    description: str | None = Field(default=None, description="og:description - A description of the content")
    image: str | None = Field(default=None, description="og:image - URL to an image representing the content")
    url: str | None = Field(default=None, description="og:url - The canonical URL of the content")
    site_name: str | None = Field(default=None, description="og:site_name - The name of the website")
    type: str | None = Field(default=None, description="og:type - The type of content (e.g., website, article)")


class TwitterCardData(BaseModel):
    card: str | None = Field(default=None, description="twitter:card - The card type (summary, summary_large_image, etc.)")
    title: str | None = Field(default=None, description="twitter:title - Title of the content")
    description: str | None = Field(default=None, description="twitter:description - Description of the content")
    image: str | None = Field(default=None, description="twitter:image - URL to the image")
    site: str | None = Field(default=None, description="twitter:site - @username of the website")
    creator: str | None = Field(default=None, description="twitter:creator - @username of the content creator")


class StandardMetadata(BaseModel):
    title: str | None = Field(default=None, description="The page title from the <title> tag")
    description: str | None = Field(default=None, description="Meta description of the page")
    keywords: str | None = Field(default=None, description="Meta keywords of the page")
    author: str | None = Field(default=None, description="Author of the page content")
    canonical_url: str | None = Field(default=None, description="Canonical URL of the page")
    favicon: str | None = Field(default=None, description="URL to the favicon")


class MetadataResponse(BaseModel):
    url: str = Field(description="The URL that was processed")
    standard: StandardMetadata = Field(description="Standard HTML meta tags")
    opengraph: OpenGraphData = Field(description="OpenGraph meta tags")
    twitter: TwitterCardData = Field(description="Twitter Card meta tags")
    json_ld: list[dict] | None = Field(default=None, description="JSON-LD structured data found on the page")
    custom: dict[str, str | None] | None = Field(default=None, description="Results from custom CSS selectors")
    cached: bool = Field(default=False, description="Whether this result was served from cache")
    error: str | None = Field(default=None, description="Error message if extraction failed")

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "url": "https://github.com",
                    "standard": {
                        "title": "GitHub: Let's build from here",
                        "description": "GitHub is where over 100 million developers shape the future of software.",
                        "keywords": None,
                        "author": None,
                        "canonical_url": "https://github.com/",
                        "favicon": "https://github.githubassets.com/favicons/favicon.svg"
                    },
                    "opengraph": {
                        "title": "GitHub: Let's build from here",
                        "description": "GitHub is where over 100 million developers shape the future of software.",
                        "image": "https://github.githubassets.com/images/modules/site/social-cards/campaign-social.png",
                        "url": "https://github.com/",
                        "site_name": "GitHub",
                        "type": "website"
                    },
                    "twitter": {
                        "card": "summary_large_image",
                        "title": "GitHub: Let's build from here",
                        "description": "GitHub is where over 100 million developers shape the future of software.",
                        "image": "https://github.githubassets.com/images/modules/site/social-cards/campaign-social.png",
                        "site": "@github",
                        "creator": None
                    },
                    "json_ld": None,
                    "custom": None,
                    "cached": False,
                    "error": None
                }
            ]
        }
    }
