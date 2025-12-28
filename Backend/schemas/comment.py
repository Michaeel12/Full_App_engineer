from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CommentCreate(BaseModel):
    content: str
    ticket_id: int

class CommentUpdate(BaseModel):
    content: Optional[str] = None

class UserBasic(BaseModel):
    id: int
    username: str
    full_name: Optional[str] = None
    is_admin: bool = False

class CommentRead(BaseModel):
    id: int
    content: str
    created_at: datetime
    updated_at: datetime
    ticket_id: Optional[int] = None
    user_id: Optional[int] = None
    
    class Config:
        orm_mode = True

class CommentWithUser(CommentRead):
    user: Optional[UserBasic] = None
    
    class Config:
        orm_mode = True
