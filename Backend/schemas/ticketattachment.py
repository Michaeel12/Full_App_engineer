from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class TicketAttachmentCreate(BaseModel):
    filename: str
    content_type: str
    size: int
    ticket_id: int
    user_id: Optional[int] = None

class TicketAttachmentRead(BaseModel):
    id: int
    filename: str
    content_type: str
    size: int
    created_at: datetime
    ticket_id: Optional[int] = None
    user_id: Optional[int] = None

    class Config:
        orm_mode = True

class TicketAttachmentUpdate(BaseModel):
    filename: Optional[str] = None
    content_type: Optional[str] = None
    size: Optional[int] = None
