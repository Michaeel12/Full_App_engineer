from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, TYPE_CHECKING
from datetime import datetime, timezone


if TYPE_CHECKING:
    from .user import User
    from .ticket import Ticket

class Comment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    content: str = Field(nullable=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    ticket_id: Optional[int] = Field(default=None, foreign_key="ticket.id")
    user_id: Optional[int] = Field(default=None, foreign_key="user.id")
    
    
    ticket: Optional["Ticket"] = Relationship(back_populates="comments")
    user: Optional["User"] = Relationship(back_populates="comments")
