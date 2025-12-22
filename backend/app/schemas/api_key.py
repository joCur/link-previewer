from datetime import datetime
from pydantic import BaseModel


class APIKeyCreate(BaseModel):
    name: str


class APIKeyResponse(BaseModel):
    id: int
    name: str
    key_prefix: str
    created_at: datetime
    last_used_at: datetime | None
    is_active: bool

    class Config:
        from_attributes = True


class APIKeyCreated(BaseModel):
    id: int
    name: str
    key: str  # Full key, only shown once at creation
    key_prefix: str
    created_at: datetime
