from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List, TYPE_CHECKING
from datetime import datetime, timezone

if TYPE_CHECKING:
    from .ticket import Ticket
    from .user import User

class TicketAttachment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    filename: str = Field(nullable=False)
    content_type: str = Field(nullable=False)
    size: int = Field(nullable=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    

    ticket_id: Optional[int] = Field(default=None, foreign_key="ticket.id")
    user_id: Optional[int] = Field(default=None, foreign_key="user.id")

    ticket: Optional["Ticket"] = Relationship(
        back_populates="attachments",
        sa_relationship_kwargs={"foreign_keys": "[TicketAttachment.ticket_id]"}
    )
    user: Optional["User"] = Relationship(
        back_populates="attachments",
        sa_relationship_kwargs={"foreign_keys": "[TicketAttachment.user_id]"}
    )

