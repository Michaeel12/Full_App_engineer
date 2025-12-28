from sqlmodel import Session, select, func
from models.ticket import Ticket
from models.user import User
from models.group import Group
from typing import Dict




def get_ticket_status_counts(db: Session) -> Dict[str, int]:
    statement = select(Ticket.status, func.count(Ticket.id)).group_by(Ticket.status)
    results = db.exec(statement).all()
    return {status: count for status, count in results}

def get_open_tickets_count(db: Session) -> int:
    statement = select(func.count()).where(Ticket.status == "open")
    result = db.exec(statement).one()
    return result

def get_ticket_priority_counts(db: Session) -> Dict[str, int]:
    statement = select(Ticket.priority, func.count(Ticket.id)).group_by(Ticket.priority)
    results = db.exec(statement).all()
    return {priority: count for priority, count in results}

def get_resolved_tickets_count(db: Session) -> int:
    statement = select(func.count()).where(Ticket.status == "closed")
    result = db.exec(statement).one()
    return result

def get_resolved_ticket_times(db: Session) -> Dict[int, float]:
    statement = select(Ticket.id, Ticket.created_at, Ticket.closed_at).where(
        Ticket.status == "closed",
        Ticket.closed_at.isnot(None)
    )
    results = db.exec(statement).all()
    resolved_times = {}
    for ticket_id, created_at, closed_at in results:
        duration = (closed_at - created_at).total_seconds()
        resolved_times[ticket_id] = duration
    return resolved_times

def get_tickets_per_user(db: Session) -> Dict[str, int]:
    statement = (
        select(User.username, func.count(Ticket.id))
        .join(Ticket, Ticket.user_id == User.id)
        .group_by(User.username)
    )
    results = db.exec(statement).all()
    return {username: count for username, count in results}

def get_tickets_by_status(db: Session, status: str) -> int:
    statement = select(func.count()).where(Ticket.status == status)
    result = db.exec(statement).one()
    return result

def get_assigned_tickets_per_user(db: Session) -> Dict[str, int]:
    statement = (
        select(User.username, func.count(Ticket.id))
        .join(Ticket, Ticket.assignee_id == User.id)
        .group_by(User.username)
    )
    results = db.exec(statement).all()
    return {username: count for username, count in results}

def get_tickets_by_category(db: Session) -> Dict[str, int]:
    statement = select(Ticket.category, func.count(Ticket.id)).group_by(Ticket.category)
    results = db.exec(statement).all()
    return {(category if category else "Bez kategorii"): count for category, count in results}

def get_group_tickets_count(db: Session) -> Dict[str, int]:
    statement = (
        select(Group.name, func.count(Ticket.id))
        .join(Ticket, Ticket.group_id == Group.id)
        .where(Ticket.group_id.isnot(None))
        .group_by(Group.name)
    )
    result = db.exec(statement).all()
    return {group_name: count for group_name, count in result}

def get_reolved_ticket_by_user(db: Session) -> Dict[str, int]:
    statement = (
        select(User.username, func.count(Ticket.id))
        .join(Ticket, Ticket.user_id == User.id)
        .where(Ticket.status == "closed")
        .group_by(User.username)
    )
    results = db.exec(statement).all()
    return {username: count for username, count in results}

