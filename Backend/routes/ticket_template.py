import logging
import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlmodel import Session
from database import get_session
from typing import List, Optional
from auth.dependencies import get_current_user, require_admin
from schemas.ticket_template import TicketTemplateCreate, TicketTemplateRead, TicketTemplateUpdate
from models.user import User
from models.ticket_template import TicketTemplate
from crud.ticket_template import (
    create_ticket_template,
    get_ticket_template_by_id,
    get_all_ticket_templates,
    delete_ticket_template,
    update_ticket_template
)

logger = logging.getLogger(__name__)

ticket_template_router = APIRouter()
@ticket_template_router.post("/create", response_model=TicketTemplateRead)
def create_ticket_template_endpoint(
    name: str = Form(...),
    description: Optional[str] = Form(None),
    default_status: str = Form("open"),
    default_priority: str = Form("medium"),
    default_SLA: Optional[str] = Form(None),
    default_departments: Optional[str] = Form(None),
    default_category: Optional[str] = Form(None),
    default_description: Optional[str] = Form(None),
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin)
):
    new_template = create_ticket_template(
        db=db,
        name=name,
        description=description,
        default_status=default_status,
        default_priority=default_priority,
        default_SLA=default_SLA,
        default_departments=default_departments,
        default_category=default_category,
        default_description=default_description
    )
    logger.info(f"Ticket template created: {new_template.id} by {current_user.username}")
    return new_template

@ticket_template_router.get("/{template_id}", response_model=TicketTemplateRead)
def read_ticket_template(
    template_id: int, 
    db: Session = Depends(get_session)
):
    template = get_ticket_template_by_id(db, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Ticket template not found")
    return template

@ticket_template_router.get("/", response_model=List[TicketTemplateRead])
def read_ticket_templates(db: Session = Depends(get_session)):
    return get_all_ticket_templates(db)

@ticket_template_router.put("/{template_id}", response_model=TicketTemplateRead)
def update_ticket_template_endpoint(
    template_id: int, 
    template_data: TicketTemplateUpdate,
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin)
):
    updated_template = update_ticket_template(db, template_id, **template_data.dict(exclude_unset=True))
    if not updated_template:
        raise HTTPException(status_code=404, detail="Ticket template not found")
    return updated_template

@ticket_template_router.delete("/{template_id}")
def delete_ticket_template_endpoint(
    template_id: int, 
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin)
):
    success = delete_ticket_template(db, template_id)
    if not success:
        raise HTTPException(status_code=404, detail="Ticket template not found")
    return {"message": "Ticket template deleted successfully"}