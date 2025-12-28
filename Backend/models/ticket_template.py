from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime, timezone


class TicketTemplate(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, nullable=False, unique=True)
    description: Optional[str] = Field(default=None, nullable=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    default_status: str = Field(default="open", nullable=False)
    default_priority: str = Field(default="medium", nullable=False)
    default_SLA: Optional[str] = Field(default=None, nullable=True)
    default_departments: Optional[str] = Field(default=None, nullable=True)
    default_category: Optional[str] = Field(default=None, nullable=True)
    default_description: Optional[str] = Field(default=None, nullable=True)
    
