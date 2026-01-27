from sqlmodel import Session, select
from models.user import User
from auth.security import hash_password
from auth.ip_utils import get_client_ip
from fastapi import Request
from models.userpermissions import UserPermissions
from models.ticket import Ticket
from models.comment import Comment
from models.ticketattachment import TicketAttachment
from typing import Optional

def create_user(db: Session, username: str, email: str, password: str, full_name: str = None) -> User:
    hashed_password = hash_password(password)
    user = User(
        username=username, 
        email=email, 
        password=hashed_password, 
        full_name=full_name,
        role="employee",
        is_admin=False,
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    permissions = UserPermissions(
        user_id=user.id,
        can_create_ticket=True,
        can_view_ticket=True,
        can_edit_ticket=False,
        can_delete_ticket=False,
        can_assign_ticket=False,
        can_add_guides=False,
        can_change_password=True,
        can_change_username=False,
        can_see_IP_address=False,
        can_add_group_tickets=False,
        can_view_SLA=False
    )
    db.add(permissions)
    db.commit()
    db.refresh(user)

    return user

def get_me_info(db: Session, user_id: int) -> User:
    statement = select(User).where(User.id == user_id)
    user = db.exec(statement).first()
    if not user:
        return None
    return user

def update_user_password(db: Session, user_id: int, new_password: str) -> User:
    user = get_user_by_id(db, user_id)
    if not user:
        return None
    
    user.password = hash_password(new_password)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def update_user_info(db: Session, user_id: int, username: str = None, email: str = None, full_name: str = None) -> User:
    user = get_user_by_id(db, user_id)
    if not user:
        return None
    
    if username:
        user.username = username
    if email:
        user.email = email
    if full_name:
        user.full_name = full_name
    
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def get_user_by_username(db: Session, username: str) -> User:
    statement = select(User).where(User.username == username)
    user = db.exec(statement).first()
    return user

def get_user_by_email(db: Session, email: str) -> User:
    statement = select(User).where(User.email == email)
    user = db.exec(statement).first()
    return user

def get_user_by_id(db: Session, user_id: int) -> User:
    statement = select(User).where(User.id == user_id)
    user = db.exec(statement).first()
    return user

def update_user(db: Session, user_id: int, username: str = None, email: str = None, full_name: str = None) -> User:
    user = get_user_by_id(db, user_id)
    if not user:
        return None
    
    if username:
        user.username = username
    if email:
        user.email = email
    if full_name:
        user.full_name = full_name
    
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def update_user_info_for_admin(db: Session, user_id: int, username: str = None, email: str = None, full_name: str = None, is_admin: bool = None, is_active: bool = None, role: str = None, department: str = None) -> User:
    user = get_user_by_id(db, user_id)
    if not user:
        return None

    if username:
        user.username = username
    if email:
        user.email = email
    if full_name:
        user.full_name = full_name
    if is_admin is not None:
        user.is_admin = is_admin
    if is_active is not None:
        user.is_active = is_active
    if role:
        user.role = role
    if department is not None:
        user.department = department
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def delete_user(db: Session, user_id: int) -> bool:
    user = get_user_by_id(db, user_id)
    if not user:
        return False

    # Ustaw user_id na NULL w zgłoszeniach utworzonych przez użytkownika
    tickets_created = db.exec(select(Ticket).where(Ticket.user_id == user_id)).all()
    for ticket in tickets_created:
        ticket.user_id = None
        db.add(ticket)
    
    # Ustaw assignee_id na NULL w zgłoszeniach przypisanych do użytkownika
    tickets_assigned = db.exec(select(Ticket).where(Ticket.assignee_id == user_id)).all()
    for ticket in tickets_assigned:
        ticket.assignee_id = None
        db.add(ticket)
    
    # Ustaw user_id na NULL w komentarzach użytkownika
    comments = db.exec(select(Comment).where(Comment.user_id == user_id)).all()
    for comment in comments:
        comment.user_id = None
        db.add(comment)
    
    # Ustaw user_id na NULL w załącznikach użytkownika
    attachments = db.exec(select(TicketAttachment).where(TicketAttachment.user_id == user_id)).all()
    for attachment in attachments:
        attachment.user_id = None
        db.add(attachment)
    
    # Uprawnienia zostaną usunięte automatycznie dzięki cascade="all, delete-orphan"
    
    db.delete(user)
    db.commit()
    return True


def get_all_users(db: Session) -> list[User]:
    statement = select(User)
    users = db.exec(statement).all()
    return users
