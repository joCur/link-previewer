from datetime import datetime
from sqlalchemy import String, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class MetadataCache(Base):
    __tablename__ = "metadata_cache"

    id: Mapped[int] = mapped_column(primary_key=True)
    url_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)  # SHA256 of URL
    url: Mapped[str] = mapped_column(Text)
    metadata_json: Mapped[str] = mapped_column(Text)  # JSON string of extracted metadata
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime, index=True)
