from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime, timezone


class MailConfig(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    smtp_server: str = Field(nullable=False)
    smtp_port: int = Field(nullable=False)
    use_tls: bool = Field(default=True, nullable=False)
    use_ssl: bool = Field(default=False, nullable=False)
    username: Optional[str] = Field(default=None, nullable=True)
    password: Optional[str] = Field(default=None, nullable=True)
    sender_email: str = Field(nullable=False)
    sender_name: Optional[str] = Field(default=None, nullable=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))