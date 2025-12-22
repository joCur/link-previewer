from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.database import engine, Base
from app.routers import auth_router, api_keys_router, metadata_router
from app.routers.metadata import limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup
    Base.metadata.create_all(bind=engine)
    yield


API_DESCRIPTION = """
## Link Previewer API

Extract rich metadata from any URL for generating link previews.

### Features

* **OpenGraph tags** - title, description, image, site_name, type
* **Twitter Card tags** - card type, title, description, image
* **Standard meta tags** - title, description, keywords, author, favicon
* **JSON-LD structured data** - Schema.org data embedded in pages
* **Custom CSS selectors** - Extract any element using CSS selectors

### Authentication

This API uses two authentication methods:

1. **JWT Bearer Token** - For user account operations (managing API keys)
   - Obtain a token via `/api/auth/login`
   - Include in header: `Authorization: Bearer <token>`

2. **API Key** - For metadata extraction
   - Create keys in the dashboard or via `/api/keys`
   - Include in header: `X-API-Key: <your_api_key>`

### Rate Limits

- **Metadata API**: 100 requests per minute per API key
- **Login**: 10 requests per minute per IP
- **Register**: 5 requests per minute per IP
"""

app = FastAPI(
    title="Link Previewer API",
    description=API_DESCRIPTION,
    version="1.0.0",
    lifespan=lifespan,
    openapi_tags=[
        {
            "name": "Authentication",
            "description": "User registration, login, and account management",
        },
        {
            "name": "API Keys",
            "description": "Create and manage API keys for accessing the metadata endpoint",
        },
        {
            "name": "Metadata",
            "description": "Extract metadata from URLs",
        },
    ],
    contact={
        "name": "Link Previewer",
    },
    license_info={
        "name": "MIT",
    },
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS - Allow all origins for public API
# Security is handled by API keys, not origin restrictions
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,  # Must be False when allow_origins=["*"]
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key"],
)

# Routers
app.include_router(auth_router)
app.include_router(api_keys_router)
app.include_router(metadata_router)


@app.get("/api/health")
def health_check():
    return {"status": "healthy"}
