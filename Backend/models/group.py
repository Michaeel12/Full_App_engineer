from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List, TYPE_CHECKING
from datetime import datetime, timezone
from .usergrouplink import UserGroupLink

if TYPE_CHECKING:
    from .user import User
    from .ticket import Ticket

class Group(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, nullable=False, unique=True)
    description: Optional[str] = Field(default=None, nullable=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    users: List["User"] = Relationship(
        back_populates="groups",
        link_model=UserGroupLink
    )
    
    tickets: List["Ticket"] = Relationship(
        back_populates="group",
        sa_relationship_kwargs={"foreign_keys": "[Ticket.group_id]"}
    )