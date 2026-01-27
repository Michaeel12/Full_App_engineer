import logging
import os
import shutil
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlmodel import Session
from database import get_session
from crud.ticketattachment import (
    create_ticket_attachment,
    get_ticket_attachments_by_ticket_id,
    get_ticket_attachments_by_user_id,
    delete_ticket_attachment,
    get_ticket_attachment_by_id,
    update_ticket_attachment,
    get_all_ticket_attachments
)
from auth.dependencies import get_current_user
from schemas.ticketattachment import  TicketAttachmentCreate, TicketAttachmentRead, TicketAttachmentUpdate
from models.user import User
from typing import List
from fastapi.responses import FileResponse
import uuid


logger = logging.getLogger(__name__)


def encode_filename_header(filename: str) -> str:
    """
    Enkoduje nazwę pliku dla nagłówka Content-Disposition zgodnie z RFC 5987.
    Obsługuje znaki Unicode (np. polskie znaki diakrytyczne).
    Zwraca string zawierający tylko znaki ASCII-safe.
    """
    try:
        ascii_filename = filename.encode('ascii').decode('ascii')
        return f'attachment; filename="{ascii_filename}"'
    except UnicodeEncodeError:
        safe_filename = ''.join(c if (c.isascii() and (c.isalnum() or c in ('-', '_', '.'))) else '_' for c in filename)
        encoded_filename = quote(filename, safe='')
        return f"attachment; filename=\"{safe_filename}\"; filename*=UTF-8''{encoded_filename}"


ticketattachment_router = APIRouter()

UPLOAD_DIR = "attachments"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@ticketattachment_router.post("/create", response_model=TicketAttachmentRead)
def create_ticket_attachment_endpoint(
    ticket_data: TicketAttachmentCreate,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    new_attachment = create_ticket_attachment(
        db=db,
        ticket_id=ticket_data.ticket_id,
        user_id=current_user.id,
        filename=ticket_data.filename,
        content_type=ticket_data.content_type,
        size=ticket_data.size
    )
    logger.info(f"New ticket attachment created: {new_attachment.id} for ticket {ticket_data.ticket_id}")
    return new_attachment

@ticketattachment_router.get("/{attachment_id}", response_model=TicketAttachmentRead)
def get_ticket_attachment_endpoint(
    attachment_id: int,
    db: Session = Depends(get_session)
):
    attachment = get_ticket_attachment_by_id(db, attachment_id)
    if not attachment:
        logger.warning(f"Ticket attachment not found: {attachment_id}")
        raise HTTPException(status_code=404, detail="Ticket attachment not found")
    logger.info(f"Fetched ticket attachment: {attachment.id}")
    return attachment

@ticketattachment_router.get("/ticket/{ticket_id}", response_model=List[TicketAttachmentRead])
def get_ticket_attachments_by_ticket_endpoint(
    ticket_id: int,
    db: Session = Depends(get_session)
):
    attachments = get_ticket_attachments_by_ticket_id(db, ticket_id)
    if not attachments:
        logger.warning(f"No attachments found for ticket: {ticket_id}")
        raise HTTPException(status_code=404, detail="No attachments found for this ticket")
    logger.info(f"Fetched attachments for ticket: {ticket_id}")
    return attachments

@ticketattachment_router.get("/user/{user_id}", response_model=List[TicketAttachmentRead])
def get_ticket_attachments_by_user_endpoint(
    user_id: int,
    db: Session = Depends(get_session)
):
    attachments = get_ticket_attachments_by_user_id(db, user_id)
    if not attachments:
        logger.warning(f"No attachments found for user: {user_id}")
        raise HTTPException(status_code=404, detail="No attachments found for this user")
    logger.info(f"Fetched attachments for user: {user_id}")
    return attachments

@ticketattachment_router.delete("/{attachment_id}", response_model=dict)
def delete_ticket_attachment_endpoint(
    attachment_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    attachment = get_ticket_attachment_by_id(db, attachment_id)
    if not attachment:
        logger.warning(f"Ticket attachment not found for deletion: {attachment_id}")
        raise HTTPException(status_code=404, detail="Ticket attachment not found")
    
    if delete_ticket_attachment(db, attachment_id):
        logger.info(f"Ticket attachment deleted: {attachment.id}")
        return {"message": "Ticket attachment deleted successfully"}
    else:
        logger.error(f"Failed to delete ticket attachment: {attachment_id}")
        raise HTTPException(status_code=500, detail="Failed to delete ticket attachment")

@ticketattachment_router.put("/{attachment_id}", response_model=TicketAttachmentRead)
def update_ticket_attachment_endpoint(
    attachment_id: int,
    ticket_data: TicketAttachmentUpdate,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    attachment = get_ticket_attachment_by_id(db, attachment_id)
    if not attachment:
        logger.warning(f"Ticket attachment not found for update: {attachment_id}")
        raise HTTPException(status_code=404, detail="Ticket attachment not found")
    
    updated_attachment = update_ticket_attachment(
        db=db,
        attachment_id=attachment_id,
        file_path=ticket_data.filename if ticket_data.filename else attachment.filename
    )
    
    logger.info(f"Ticket attachment updated: {updated_attachment.id}")
    return updated_attachment

ALLOWED_TYPES = {"image/png", "image/jpeg", "application/pdf"}
MAX_FILE_SIZE = 10 * 1024 * 1024 

@ticketattachment_router.post("/upload/", response_model=TicketAttachmentRead)
def upload_attachment(
    ticket_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    # Walidacja typu pliku
    if file.content_type not in ALLOWED_TYPES:
        logger.warning(f"File type not allowed: {file.content_type}")
        raise HTTPException(status_code=400, detail="File type not allowed. Allowed: PNG, JPEG, PDF.")

    # Wczytaj plik do pamięci, aby sprawdzić rozmiar
    file_bytes = file.file.read()
    file_size = len(file_bytes)
    if file_size > MAX_FILE_SIZE:
        logger.warning(f"File too large: {file_size} bytes")
        raise HTTPException(status_code=400, detail="File too large. Max size: 10MB.")

    # Unikalna nazwa pliku
    ext = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    # Zapisz plik na dysku
    with open(file_path, "wb") as buffer:
        buffer.write(file_bytes)

    # Dodaj rekord do bazy
    attachment = create_ticket_attachment(
        db=db,
        ticket_id=ticket_id,
        user_id=current_user.id,
        filename=unique_filename,
        content_type=file.content_type,
        size=file_size
    )
    logger.info(f"Uploaded attachment: {attachment.id} for ticket {ticket_id} | Ścieżka: {file_path}")
    logger.info(f"Attachment zapisany w bazie: id={attachment.id}, ticket_id={attachment.ticket_id}, filename={attachment.filename}")
    return attachment

@ticketattachment_router.get("/download/{attachment_id}")
def download_attachment(
    attachment_id: int,
    db: Session = Depends(get_session)
):
    attachment = get_ticket_attachment_by_id(db, attachment_id)
    logger.info(f"Pobieranie attachment: id={attachment_id}, ticket_id={getattr(attachment, 'ticket_id', None)}, filename={getattr(attachment, 'filename', None)}")
    if not attachment:
        logger.warning(f"Attachment not found for download: {attachment_id}")
        raise HTTPException(status_code=404, detail="Attachment not found")
    file_path = os.path.abspath(os.path.join(UPLOAD_DIR, attachment.filename))
    logger.info(f"DOWNLOAD: {file_path}")
    if not os.path.isfile(file_path):
        logger.error(f"File does not exist: {file_path}")
        raise HTTPException(status_code=404, detail="File does not exist")
    logger.info(f"Downloading attachment: {attachment.id}")
    # Nie używamy parametru filename w FileResponse, bo nie obsługuje znaków Unicode
    content_disposition = encode_filename_header(attachment.filename)
    return FileResponse(
        file_path,
        media_type=attachment.content_type,
        headers={
            "Content-Disposition": content_disposition
        }
    )