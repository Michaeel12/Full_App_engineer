import logging
import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlmodel import Session
from fastapi import BackgroundTasks
from database import get_session
from crud.ticket import ( 
    create_new_ticket, 
    get_ticket_by_id, 
    get_all_tickets, 
    delete_ticket, 
    update_ticket, 
    get_tickets_by_user_id, 
    change_ticket_assignee, 
    get_open_tickets_by_user_id,
    get_tickets_by_group_id
)
from auth.dependencies import get_current_user, require_admin
from schemas.ticket import TicketCreate, TicketRead, TicketUpdate, TicketChangeAssignee
from models.user import User
from typing import List, Optional
from fastapi import Request
from auth.ip_utils import get_client_ip
from datetime import datetime
from crud.userpermissions import get_user_permissions


logger = logging.getLogger(__name__)

ticket_router = APIRouter()

@ticket_router.post("/create_with_attachment", response_model=TicketRead)
async def create_ticket_with_attachment(
    request: Request,
    title: str = Form(...),
    description: str = Form(...),
    departments: str = Form(...),
    category: str = Form(...),
    priority: str = Form(...),
    is_group_ticket: bool = Form(False),
    group_id: Optional[int] = Form(None),
    SLA: str = Form(...),
    due_date: Optional[datetime] = Form(None),
    files: List[UploadFile] = File(default=[]), 
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_create_ticket:
        logger.warning(f"User {current_user.username} attempted to create a ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to create tickets")
    elif not userperm.can_add_group_tickets and is_group_ticket:
        logger.warning(f"User {current_user.username} attempted to create a group ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to create group tickets")
    else:
        client_ip = get_client_ip(request)
        logger.info(f"Creating ticket from IP: {client_ip}")
        
        new_ticket = create_new_ticket(
            db=db,
            title=title,
            description=description,
            user_id=current_user.id,
            status="open",
            priority=priority,
            SLA=SLA,
            departments=departments,
            category=category,
            group_id=group_id if is_group_ticket else None,
            is_group_ticket=is_group_ticket,
            client_ip=client_ip,
            due_date=due_date
        )

        if files and len(files) > 0:
            upload_dir = "attachments"
            os.makedirs(upload_dir, exist_ok=True)
            
            from crud.ticketattachment import create_ticket_attachment
            
            for file in files:
                
                if file.filename:
                    
                    content = await file.read()
                    
                   
                    if len(content) > 0:
                       
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
                        unique_filename = f"{timestamp}_{file.filename}"
                        file_path = os.path.join(upload_dir, unique_filename)
                        
                        
                        with open(file_path, "wb") as f_out:
                            f_out.write(content)
                        
                        
                        file_size = os.path.getsize(file_path)
                        
                       
                        create_ticket_attachment(
                            db=db,
                            ticket_id=new_ticket.id,
                            user_id=current_user.id,
                            filename=unique_filename,
                            content_type=file.content_type or "application/octet-stream",
                            size=file_size
                        )
                        
                        logger.info(f"Saved attachment: {unique_filename} ({file_size} bytes)")
                    else:
                        logger.warning(f"Skipped empty file: {file.filename}")
        
        logger.info(f"Ticket #{new_ticket.id} created with {len(files) if files else 0} attachments from IP: {client_ip}")
        return new_ticket


@ticket_router.post("/change-assignee", response_model=TicketRead)
def change_ticket_assignee_endpoint(data: TicketChangeAssignee, db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_assign_ticket:
        logger.warning(f"User {current_user.username} attempted to assign ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to assign tickets")
    
    ticket = get_ticket_by_id(db, data.ticket_id)
    if not ticket:
        logger.warning(f"Ticket not found for assignee change: {data.ticket_id}")
        raise HTTPException(status_code=404, detail="Ticket not found")

    if ticket.user_id != current_user.id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to change assignee of a ticket they do not own: {data.ticket_id}")
        raise HTTPException(status_code=403, detail="You do not have permission to change the assignee of this ticket")

    updated_ticket = change_ticket_assignee(
        db=db,
        ticket_id=data.ticket_id,
        assignee_id=data.assignee_id
    )

    if not updated_ticket:
        logger.error(f"Failed to change assignee for ticket: {data.ticket_id}")
        raise HTTPException(status_code=500, detail="Failed to change assignee")

    logger.info(f"Ticket assignee changed: {updated_ticket.id} - {updated_ticket.title}")
    return updated_ticket



@ticket_router.post("/create", response_model=TicketRead)
def create_ticket_endpoint(request: Request, ticket_data: TicketCreate, db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_create_ticket:
        logger.warning(f"User {current_user.username} attempted to create a ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to create tickets")
    
    is_group_ticket = ticket_data.group_id is not None
    if is_group_ticket and (not userperm or not userperm.can_add_group_tickets):
        logger.warning(f"User {current_user.username} attempted to create a group ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to create group tickets")
    
    client_ip = get_client_ip(request)
    new_ticket = create_new_ticket(
        db=db, 
        title=ticket_data.title, 
        description=ticket_data.description,
        user_id=current_user.id,
        status=ticket_data.status,
        priority=ticket_data.priority,
        SLA=ticket_data.SLA,
        departments=ticket_data.departments,
        category=ticket_data.category,
        group_id=ticket_data.group_id,
        client_ip=client_ip,
        due_date=ticket_data.due_date
    )
    logger.info(f"New ticket created: {new_ticket.id} - {new_ticket.title}")
    return new_ticket

@ticket_router.get("/my", response_model=List[TicketRead])
def get_tickets_by_user_id_endpoint(db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_view_ticket:
        logger.warning(f"User {current_user.username} attempted to view tickets without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to view tickets")
    
    tickets = get_tickets_by_user_id(db, current_user.id)
    logger.info(f"Fetched {len(tickets)} tickets for user: {current_user.id}")
    return tickets

@ticket_router.get("/myopen", response_model=List[TicketRead])
def get_open_tickets_by_user_id_endpoint(db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_view_ticket:
        logger.warning(f"User {current_user.username} attempted to view tickets without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to view tickets")
    
    tickets = get_open_tickets_by_user_id(db, current_user.id)
    logger.info(f"Fetched {len(tickets)} open tickets for user: {current_user.id}")
    return tickets

@ticket_router.get("/mygroup", response_model=List[TicketRead])
def get_tickets_by_group_id_endpoint(db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_view_ticket:
        logger.warning(f"User {current_user.username} attempted to view group tickets without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to view tickets")
    
    if not current_user.groups or len(current_user.groups) == 0:
        logger.warning(f"User {current_user.username} does not belong to any group")
        raise HTTPException(status_code=400, detail="You do not belong to any group")

    # Pobierz tickety ze wszystkich grup użytkownika
    all_tickets = []
    for group in current_user.groups:
        tickets = get_tickets_by_group_id(db, group.id)
        all_tickets.extend(tickets)
    
    # Usuń duplikaty (jeśli ticket należy do wielu grup)
    unique_tickets = list({ticket.id: ticket for ticket in all_tickets}.values())
    
    logger.info(f"Fetched {len(unique_tickets)} tickets for user {current_user.username}'s groups")
    return unique_tickets

@ticket_router.get("/{ticket_id}", response_model=TicketRead)
def get_ticket_endpoint(ticket_id: int, db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_view_ticket:
        logger.warning(f"User {current_user.username} attempted to view ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to view tickets")
    
    ticket = get_ticket_by_id(db, ticket_id)
    

    if not ticket:
        logger.warning(f"Ticket not found: {ticket_id}")
        raise HTTPException(status_code=404, detail="Ticket not found")
    logger.info(f"Fetched ticket: {ticket.id} - {ticket.title}")
    return ticket

@ticket_router.delete("/{ticket_id}", response_model=dict)
def delete_ticket_endpoint(ticket_id: int, db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_delete_ticket:
        logger.warning(f"User {current_user.username} attempted to delete ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to delete tickets")
    
    ticket = get_ticket_by_id(db, ticket_id)
    if not ticket:
        logger.warning(f"Ticket not found for deletion: {ticket_id}")
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if ticket.user_id != current_user.id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to delete a ticket they do not own: {ticket_id}")
        raise HTTPException(status_code=403, detail="You do not have permission to delete this ticket")
    
    if delete_ticket(db, ticket_id):
        logger.info(f"Ticket deleted: {ticket.id} - {ticket.title}")
        return {"message": "Ticket deleted successfully"}
    else:
        logger.error(f"Failed to delete ticket: {ticket_id}")
        raise HTTPException(status_code=500, detail="Failed to delete ticket")

@ticket_router.put("/{ticket_id}", response_model=TicketRead)
def update_ticket_endpoint(ticket_id: int, ticket_data: TicketUpdate, db: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    userperm = get_user_permissions(db, current_user.id)
    if not userperm or not userperm.can_edit_ticket:
        logger.warning(f"User {current_user.username} attempted to edit ticket without permission")
        raise HTTPException(status_code=403, detail="You do not have permission to edit tickets")
    
    ticket = get_ticket_by_id(db, ticket_id)
    if not ticket:
        logger.warning(f"Ticket not found for update: {ticket_id}")
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if ticket.user_id != current_user.id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to update a ticket they do not own: {ticket_id}")
        raise HTTPException(status_code=403, detail="You do not have permission to update this ticket")
    
    

    updated_ticket = update_ticket(
        db=db,
        ticket_id=ticket_id,
        title=ticket_data.title,
        description=ticket_data.description,
        status=ticket_data.status,
        priority=ticket_data.priority,
        SLA=ticket_data.SLA,
        departments=ticket_data.departments if hasattr(ticket_data, 'departments') else None,
        category=ticket_data.category if hasattr(ticket_data, 'category') else None,
        due_date=ticket_data.due_date
    )

    
    logger.info(f"Ticket updated: {updated_ticket.id} - {updated_ticket.title}")
    return updated_ticket

@ticket_router.get("/", response_model=List[TicketRead])
def get_all_tickets_endpoint(db: Session = Depends(get_session), current_user: User = Depends(require_admin)):
    tickets = get_all_tickets(db)
    logger.info(f"Admin {current_user.username} fetched {len(tickets)} tickets")
    return tickets


