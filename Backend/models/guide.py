from sqlmodel import SQLModel, Field, Relationship
from typing import Optional
from datetime import datetime, timezone


class Guide(SQLModel, table=True):

    id: Optional[int] = Field(default=None, primary_key=True)
    title: str = Field(index=True, nullable=False)
    content_type: str = Field(nullable=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    files: Optional[str] = Field(default=None, nullable=True)
    file_extension: Optional[str] = Field(default=None, nullable=True)  # np. .pdf, .jpg, .mp4
    size: Optional[int] = Field(default=None, nullable=True)
    view_count: int = Field(default=0, nullable=False)
    duration: Optional[int] = Field(default=None, nullable=True)  

    created_by_id: Optional[int] = Field(default=None, foreign_key="user.id")
