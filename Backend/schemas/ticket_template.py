from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class TicketTemplateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    default_status: str = "open"
    default_priority: str = "medium"
    default_SLA: Optional[str] = None
    default_departments: Optional[str] = None
    default_category: Optional[str] = None
    default_description: Optional[str] = None
    allowed_departments: Optional[str] = None
    allowed_roles: Optional[str] = None

class TicketTemplateRead(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    default_status: str
    default_priority: str
    default_SLA: Optional[str] = None
    default_departments: Optional[str] = None
    default_category: Optional[str] = None
    default_description: Optional[str] = None
    allowed_departments: Optional[str] = None
    allowed_roles: Optional[str] = None

    class Config:
        orm_mode = True

class TicketTemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    default_status: Optional[str] = None
    default_priority: Optional[str] = None
    default_SLA: Optional[str] = None
    default_departments: Optional[str] = None
    default_category: Optional[str] = None
    default_description: Optional[str] = None
    allowed_departments: Optional[str] = None
    allowed_roles: Optional[str] = None
    updated_at: Optional[datetime] = None  