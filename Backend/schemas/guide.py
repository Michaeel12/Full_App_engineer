from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class GuideCreate(BaseModel):
    title: str
    content_type: str
    files: Optional[str] = None
    file_extension: Optional[str] = None
    size: Optional[int] = None
    duration: Optional[int] = None
    created_by_id: Optional[int] = None

class GuideRead(BaseModel):
    id: int
    title: str
    content_type: str
    created_at: datetime
    updated_at: datetime
    files: Optional[str] = None
    file_extension: Optional[str] = None
    size: Optional[int] = None
    view_count: int
    duration: Optional[int] = None
    created_by_id: Optional[int] = None

    class Config:
        orm_mode = True

class GuideUpdate(BaseModel):
    title: Optional[str] = None
    content_type: Optional[str] = None
    files: Optional[str] = None
    file_extension: Optional[str] = None
    size: Optional[int] = None
    duration: Optional[int] = None
    updated_at: Optional[datetime] = None  