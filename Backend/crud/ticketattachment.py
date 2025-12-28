from sqlmodel import Session, select
from typing import List
from models.ticketattachment import TicketAttachment


def create_ticket_attachment(db: Session, ticket_id: int, user_id: int, filename: str, content_type: str, size: int) -> TicketAttachment:
    attachment = TicketAttachment(
        ticket_id=ticket_id,
        user_id=user_id,
        filename=filename,
        content_type=content_type,
        size=size
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return attachment

def get_ticket_attachments_by_ticket_id(db: Session, ticket_id: int) -> list[TicketAttachment]:
    statement = select(TicketAttachment).where(TicketAttachment.ticket_id == ticket_id)
    attachments = db.exec(statement).all()
    return attachments

def get_ticket_attachments_by_user_id(db: Session, user_id: int) -> list[TicketAttachment]:
    statement = select(TicketAttachment).where(TicketAttachment.user_id == user_id)
    attachments = db.exec(statement).all()
    return attachments

def delete_ticket_attachment(db: Session, attachment_id: int) -> bool:
    statement = select(TicketAttachment).where(TicketAttachment.id == attachment_id)
    attachment = db.exec(statement).first()
    
    if not attachment:
        return False
    
    db.delete(attachment)
    db.commit()
    return True

def get_ticket_attachment_by_id(db: Session, attachment_id: int) -> TicketAttachment:
    statement = select(TicketAttachment).where(TicketAttachment.id == attachment_id)
    attachment = db.exec(statement).first()
    return attachment

def update_ticket_attachment(db: Session, attachment_id: int, filename: str = None, content_type: str = None, size: int = None) -> TicketAttachment:
    statement = (
        select(TicketAttachment)
        .where(TicketAttachment.id == attachment_id)
    )
    attachment = db.exec(statement).first()
    
    if not attachment:
        return None
    
    updated = False
    if filename is not None:
        attachment.filename = filename
        updated = True
    if content_type is not None:
        attachment.content_type = content_type
        updated = True
    if size is not None:
        attachment.size = size
        updated = True
    if updated:
        db.add(attachment)
        db.commit()
        db.refresh(attachment)
    return attachment

def get_all_ticket_attachments(db: Session) -> List[TicketAttachment]:
    statement = select(TicketAttachment)
    attachments = db.exec(statement).all()
    return attachments

