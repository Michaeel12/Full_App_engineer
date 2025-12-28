from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import UniqueConstraint
from typing import Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from .user import User
    from .group import Group

class UserGroupLink(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", nullable=False)
    group_id: int = Field(foreign_key="group.id", nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "group_id", name="uix_user_group"),
    )