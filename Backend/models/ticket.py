from sqlmodel import SQLModel, Field , Relationship
from typing import Optional, List, TYPE_CHECKING
from datetime import datetime, timezone

if TYPE_CHECKING:
    from .user import User
    from .comment import Comment
    from .ticketattachment import TicketAttachment
    from .group import Group

class Ticket(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str = Field(index=True, nullable=False)
    description: str = Field(nullable=False)
    status: str = Field(default="open", nullable=False)
    priority: str = Field(default="medium", nullable=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    closed_at: Optional[datetime] = Field(default=None, nullable=True) 
    due_date: Optional[datetime] = Field(default=None, nullable=True)  
    SLA: Optional[str] = Field(default=None, nullable=True)  
    departments: Optional[str] = Field(default=None, nullable=True) 
    category: Optional[str] = Field(default=None, nullable=True) 
    client_ip: Optional[str] = Field(default=None)


    user_id: Optional[int] = Field(default=None, foreign_key="user.id")
    assignee_id: Optional[int] = Field(default=None, foreign_key="user.id")

    author: Optional["User"] = Relationship(
        back_populates="tickets_created",
        sa_relationship_kwargs={"foreign_keys": "[Ticket.user_id]"}
    )
    assignee: Optional["User"] = Relationship(
        back_populates="tickets_assigned",
        sa_relationship_kwargs={"foreign_keys": "[Ticket.assignee_id]"}
    )
    comments: List["Comment"] = Relationship(back_populates="ticket")
    attachments: List["TicketAttachment"] = Relationship(
        back_populates="ticket",
        sa_relationship_kwargs={"foreign_keys": "[TicketAttachment.ticket_id]"}
    )
 
    is_group_ticket: bool = Field(default=False, nullable=False)
    group_id: Optional[int] = Field(default=None, foreign_key="group.id")
    
    group: Optional["Group"] = Relationship(
        back_populates="tickets",
        sa_relationship_kwargs={"foreign_keys": "[Ticket.group_id]"}
    )
