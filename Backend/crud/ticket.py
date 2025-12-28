from sqlmodel import Session, select, update, delete
from models.ticket import Ticket
from mail.sendmail import send_ticket_notification, send_ticket_created_notification
from typing import List, Optional
import logging
from datetime import datetime

logger = logging.getLogger(__name__)


def create_new_ticket(db: Session, title: str, description: str, user_id: int, status: str, priority: str, SLA: str, departments: str, category: str, group_id: Optional[int] = None, is_group_ticket: bool = False, client_ip: Optional[str] = None, due_date: Optional[datetime] = None) -> Ticket:
    new_ticket = Ticket(title=title, description=description, user_id=user_id, status=status, priority=priority, SLA=SLA, departments=departments, category=category, group_id=group_id, is_group_ticket=is_group_ticket, client_ip=client_ip, due_date=due_date)
    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)
    
    if new_ticket.user_id:
        from crud.user import get_user_by_id
        new_ticket.author = get_user_by_id(db, new_ticket.user_id)
    
   
    send_ticket_created_notification(new_ticket)
    
    return new_ticket

def get_open_tickets_by_user_id(db: Session, user_id: int) -> List[Ticket]:
    statement = select(Ticket).where(Ticket.user_id == user_id, Ticket.status != "closed").order_by(Ticket.created_at.desc())
    tickets = db.exec(statement).all()
    return tickets

def get_ticket_by_id(db: Session, ticket_id: int) -> Ticket:
    statement = select(Ticket).where(Ticket.id == ticket_id)
    ticket = db.exec(statement).first()
    return ticket

def get_all_tickets(db: Session) -> List[Ticket]:
    statement = select(Ticket).order_by(Ticket.created_at.desc())
    tickets = db.exec(statement).all()
    return tickets

def get_tickets_by_user_id(db: Session, user_id: int) -> List[Ticket]:
    statement = select(Ticket).where(Ticket.user_id == user_id).order_by(Ticket.created_at.desc())
    tickets = db.exec(statement).all()
    return tickets

def delete_ticket(db: Session, ticket_id: int) -> bool:
    statement = delete(Ticket).where(Ticket.id == ticket_id)
    result = db.exec(statement)
    db.commit()
    return result.rowcount > 0

def update_ticket(db: Session, ticket_id: int, title: str = None, description: str = None, status: str = None, priority: str = None, updated_at: str = None, SLA: str = None, departments: str = None, category: str = None, due_date: datetime = None) -> Ticket:

    statement = select(Ticket).where(Ticket.id == ticket_id)
    ticket = db.exec(statement).first()
    if not ticket:
        return None
    
    
    if ticket.user_id:
        from crud.user import get_user_by_id
        ticket.author = get_user_by_id(db, ticket.user_id)
    if ticket.assignee_id:
        from crud.user import get_user_by_id  
        ticket.assignee = get_user_by_id(db, ticket.assignee_id)
    
    old_values = {
        'title': ticket.title,
        'description': ticket.description,
        'status': ticket.status,
        'priority': ticket.priority,
        'SLA': ticket.SLA,
        'departments': ticket.departments,
        'category': ticket.category,
        'closed_at': ticket.closed_at,
        'due_date': ticket.due_date
    }
    
    
    update_values = {}
    changes = {}
    
    if title is not None and ticket.title != title:
        update_values['title'] = title
        changes['title'] = {'old': old_values['title'], 'new': title}
        
    if description is not None and ticket.description != description:
        update_values['description'] = description
        changes['description'] = {'old': old_values['description'], 'new': description}
        
    if status is not None and ticket.status != status:
        update_values['status'] = status
        changes['status'] = {'old': old_values['status'], 'new': status}
        
    if priority is not None and ticket.priority != priority:
        update_values['priority'] = priority
        changes['priority'] = {'old': old_values['priority'], 'new': priority}
        
    if SLA is not None and ticket.SLA != SLA:
        update_values['SLA'] = SLA
        changes['SLA'] = {'old': old_values['SLA'], 'new': SLA}
        
    if departments is not None and ticket.departments != departments:
        update_values['departments'] = departments
        changes['departments'] = {'old': old_values['departments'], 'new': departments}
        
    if category is not None and ticket.category != category:
        update_values['category'] = category
        changes['category'] = {'old': old_values['category'], 'new': category}
        
    if due_date is not None and ticket.due_date != due_date:
        update_values['due_date'] = due_date
        changes['due_date'] = {'old': old_values['due_date'], 'new': due_date}
    
    if update_values:
        
        update_values['updated_at'] = datetime.utcnow()
    
    if status == "closed" and old_values['status'] != "closed":
        
        closed_time = datetime.utcnow()
        update_values['closed_at'] = closed_time
        changes['closed_at'] = {'old': old_values['closed_at'], 'new': closed_time}

    
    if update_values:
        statement = (
            update(Ticket)
            .where(Ticket.id == ticket_id)
            .values(**update_values)
        )
        db.exec(statement)
        db.commit()
        
        
        updated_ticket = get_ticket_by_id(db, ticket_id)
        
        
        if updated_ticket.user_id:
            from crud.user import get_user_by_id
            updated_ticket.author = get_user_by_id(db, updated_ticket.user_id)
        if updated_ticket.assignee_id:
            from crud.user import get_user_by_id
            updated_ticket.assignee = get_user_by_id(db, updated_ticket.assignee_id)
        
        
        send_ticket_notification(
            ticket=updated_ticket,
            changes=changes
        )
        
        return updated_ticket
    
    return ticket

def get_tickets_by_group_id(db: Session, group_id: int) -> List[Ticket]:
    statement = select(Ticket).where(Ticket.group_id == group_id).order_by(Ticket.created_at.desc())
    tickets = db.exec(statement).all()
    return tickets

def change_ticket_assignee(db: Session, ticket_id: int, assignee_id: int) -> Ticket:

    statement = select(Ticket).where(Ticket.id == ticket_id)
    ticket = db.exec(statement).first()
    if not ticket:
        return None
    
    old_assignee = None
    if ticket.assignee_id:
        from crud.user import get_user_by_id
        old_assignee = get_user_by_id(db, ticket.assignee_id)
    
   
    if ticket.assignee_id == assignee_id:
        return ticket
    
    
    old_assignee_id = ticket.assignee_id
    
   
    ticket.assignee_id = assignee_id
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    
    
    if ticket.user_id:
        from crud.user import get_user_by_id
        ticket.author = get_user_by_id(db, ticket.user_id)
    if ticket.assignee_id:
        from crud.user import get_user_by_id
        ticket.assignee = get_user_by_id(db, ticket.assignee_id)
    
    old_assignee_name = old_assignee.full_name if old_assignee else "Brak"
    new_assignee_name = ticket.assignee.full_name if ticket.assignee else "Brak"
    
    changes = {
        'assignee_id': {
            'old': f"{old_assignee_name} (ID: {old_assignee_id})",
            'new': f"{new_assignee_name} (ID: {assignee_id})"
        }
    }
    

    send_ticket_notification(
        ticket=ticket,
        changes=changes
    )
    
    return ticket