from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List, TYPE_CHECKING
from .usergrouplink import UserGroupLink

if TYPE_CHECKING:
    from .ticket import Ticket
    from .comment import Comment
    from .ticketattachment import TicketAttachment
    from .group import Group
    from .userpermissions import UserPermissions

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True) 
    username: str = Field(index=True, unique=True, nullable=False) 
    password: str = Field(nullable=False)
    full_name: Optional[str] = Field(default=None, nullable=True)
    email: Optional[str] = Field(default=None, index=True, unique=True, nullable=True)
    department: Optional[str] = Field(default=None, nullable=True) 
    is_active: bool = Field(default=True)
    is_admin: bool = Field(default=False)
    is_superuser: bool = Field(default=False)
    role: str = Field(default="employee", nullable=False) 
    

    tickets_created: List["Ticket"] = Relationship(
        back_populates="author",
        sa_relationship_kwargs={"foreign_keys": "[Ticket.user_id]"}
    )
    tickets_assigned: List["Ticket"] = Relationship(
        back_populates="assignee",
        sa_relationship_kwargs={"foreign_keys": "[Ticket.assignee_id]"}
    )
    comments: List["Comment"] = Relationship(back_populates="user")
    attachments: List["TicketAttachment"] = Relationship(
        back_populates="user",
        sa_relationship_kwargs={"foreign_keys": "[TicketAttachment.user_id]"}
    )

    groups: List["Group"] = Relationship(
        back_populates="users",
        link_model=UserGroupLink
    )
    permissions: Optional["UserPermissions"] = Relationship(
        back_populates="user",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"}
    )
    
