from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class TicketCreate(BaseModel):
    title: str
    description: str
    status: Optional[str] = "open"
    priority: Optional[str] = "medium"
    departments: Optional[str] = None
    category: Optional[str] = None
    due_date: Optional[datetime] = None
    SLA: Optional[str] = None
    assignee_id: Optional[int] = None
    is_group_ticket: Optional[bool] = False
    group_id: Optional[int] = None
    client_ip: Optional[str] = None

class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    updated_at: Optional[datetime] = None
    SLA: Optional[str] = None
    due_date: Optional[datetime] = None

class TicketChangeAssignee(BaseModel):
    ticket_id: int
    assignee_id: Optional[int] = None

from schemas.comment import CommentRead

class TicketRead(BaseModel):
    id: int
    title: str
    description: str
    status: str
    priority: str
    departments: Optional[str] = None
    category: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    closed_at: Optional[datetime] = None
    due_date: Optional[datetime] = None
    SLA: Optional[str] = None
    user_id: Optional[int] = None
    assignee_id: Optional[int] = None
    client_ip: Optional[str] = None
    is_group_ticket: Optional[bool] = False
    group_id: Optional[int] = None
    comments: Optional[List[CommentRead]] = []
    client_ip: Optional[str] = None

    class Config:
        orm_mode = True
