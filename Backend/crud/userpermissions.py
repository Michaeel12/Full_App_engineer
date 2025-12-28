from sqlmodel import SQLModel, select, Session
from models.userpermissions import UserPermissions
from typing import Optional


def get_user_permissions(db: Session, user_id: int) -> Optional[UserPermissions]:
    statement = select(UserPermissions).where(UserPermissions.user_id == user_id)
    result = db.exec(statement)
    return result.first()

def update_user_permissions(db: Session, user_id: int, **permissions) -> Optional[UserPermissions]:
    user_permissions = get_user_permissions(db, user_id)
    if not user_permissions:
        return None

    for key, value in permissions.items():
        if hasattr(user_permissions, key):
            setattr(user_permissions, key, value)

    db.add(user_permissions)
    db.commit()
    db.refresh(user_permissions)
    return user_permissions