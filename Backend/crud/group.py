from sqlmodel import Session, select, update, delete
from models.group import Group
from models.user import User
from crud.user import get_user_by_id
from typing import List, Optional


def create_new_group(db: Session, name: str, description: Optional[str] = None) -> Group:
    new_group = Group(name=name, description=description)
    db.add(new_group)
    db.commit()
    db.refresh(new_group)
    return new_group

def get_group_by_id(db: Session, group_id: int) -> Optional[Group]:
    statement = select(Group).where(Group.id == group_id)
    return db.exec(statement).first()


def get_all_groups(db: Session) -> List[Group]:
    statement = select(Group)
    return db.exec(statement).all()


def update_group(db: Session, group_id: int, name: Optional[str] = None, description: Optional[str] = None) -> Optional[Group]:
    group = get_group_by_id(db, group_id)
    if not group:
        return None
    
    update_values = {}
    if name is not None:
        update_values['name'] = name
    if description is not None:
        update_values['description'] = description
    
    if update_values:
        statement = (
            update(Group)
            .where(Group.id == group_id)
            .values(**update_values)
        )
        db.exec(statement)
        db.commit()
    
    return get_group_by_id(db, group_id)

def delete_group(db: Session, group_id: int) -> bool:
    group = get_group_by_id(db, group_id)
    if not group:
        return False

    db.delete(group)
    db.commit()
    return True

def add_users_to_group(db: Session, group_id: int, users: List[User]) -> bool:
    try:
        group = get_group_by_id(db, group_id)
        if not group:
            return False

        for user in users:
            user.groups.append(group)
            db.add(user)

        db.commit()
        return True
    except Exception as e:
        db.rollback()
        raise e

def remove_user_from_group(db: Session, user_id: int, group_id: int) -> bool:
    try:
        user = get_user_by_id(db, user_id)
        if not user:
            return False
        group = get_group_by_id(db, group_id)
        if not group:
            return False

        user.groups.remove(group)
        db.add(user)
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        raise e

def get_users_in_group(db: Session, group_id: int) -> List[User]:
    group = get_group_by_id(db, group_id)
    if not group:
        return []

    return group.users