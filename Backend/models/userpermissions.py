from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List, TYPE_CHECKING

if TYPE_CHECKING:
    from .user import User

class UserPermissions(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", nullable=False, unique=True)
    can_create_ticket: bool = Field(default=True, nullable=False)
    can_view_ticket: bool = Field(default=True, nullable=False)
    can_edit_ticket: bool = Field(default=False, nullable=False)
    can_delete_ticket: bool = Field(default=False, nullable=False)
    can_assign_ticket: bool = Field(default=False, nullable=False)
    can_add_guides: bool = Field(default=False, nullable=False)
    can_change_password: bool = Field(default=True, nullable=False)
    can_change_username: bool = Field(default=False, nullable=False)
    can_see_IP_address: bool = Field(default=False, nullable=False)
    can_add_group_tickets: bool = Field(default=False, nullable=False)
    can_view_SLA: bool = Field(default=False, nullable=False)

    user: Optional["User"] = Relationship(back_populates="permissions")
