from sqlmodel import Session, select, update, delete
from models.ticket_template import TicketTemplate
from typing import List, Optional


def create_ticket_template(db: Session, name: str, description: Optional[str] = None, default_status: str = "open", default_priority: str = "medium", default_SLA: Optional[str] = None, default_departments: Optional[str] = None, default_category: Optional[str] = None, default_description: Optional[str] = None) -> TicketTemplate:
    new_template = TicketTemplate(name=name, description=description, default_status=default_status, default_priority=default_priority, default_SLA=default_SLA, default_departments=default_departments, default_category=default_category, default_description=default_description)
    db.add(new_template)
    db.commit()
    db.refresh(new_template)
    return new_template

def get_ticket_template_by_id(db: Session, template_id: int) -> Optional[TicketTemplate]:
    statement = select(TicketTemplate).where(TicketTemplate.id == template_id)
    return db.exec(statement).first()

def get_all_ticket_templates(db: Session) -> List[TicketTemplate]:
    statement = select(TicketTemplate).order_by(TicketTemplate.created_at.desc())
    return db.exec(statement).all()

def update_ticket_template(db: Session, template_id: int, name: Optional[str] = None, description: Optional[str] = None, default_status: Optional[str] = None, default_priority: Optional[str] = None, default_SLA: Optional[str] = None, default_departments: Optional[str] = None, default_category: Optional[str] = None, default_description: Optional[str] = None, updated_at: Optional[str] = None) -> Optional[TicketTemplate]:
    template = get_ticket_template_by_id(db, template_id)
    if not template:
        return None
    
    update_values = {}
    if name is not None:
        update_values['name'] = name
    if description is not None:
        update_values['description'] = description
    if default_status is not None:
        update_values['default_status'] = default_status
    if default_priority is not None:
        update_values['default_priority'] = default_priority
    if default_SLA is not None:
        update_values['default_SLA'] = default_SLA
    if default_departments is not None:
        update_values['default_departments'] = default_departments
    if default_category is not None:
        update_values['default_category'] = default_category
    if default_description is not None:
        update_values['default_description'] = default_description
    if updated_at is not None:
        update_values['updated_at'] = updated_at
    
    if update_values:
        statement = (
            update(TicketTemplate)
            .where(TicketTemplate.id == template_id)
            .values(**update_values)
        )
        db.exec(statement)
        db.commit()
    
    return get_ticket_template_by_id(db, template_id)

def delete_ticket_template(db: Session, template_id: int) -> bool:
    template = get_ticket_template_by_id(db, template_id)
    if not template:
        return False

    db.delete(template)
    db.commit()
    return True


