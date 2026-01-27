from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class MailConfigCreate(BaseModel):
    smtp_server: str
    smtp_port: int
    use_tls: Optional[bool] = True
    use_ssl: Optional[bool] = False
    username: Optional[str] = None
    password: Optional[str] = None
    sender_email: str
    sender_name: Optional[str] = None

class MailConfigRead(BaseModel):
    id: int
    smtp_server: str
    smtp_port: int
    use_tls: bool
    use_ssl: bool
    username: Optional[str] = None
    password: Optional[str] = None
    sender_email: str
    sender_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

class MailConfigUpdate(BaseModel):
    smtp_server: Optional[str] = None
    smtp_port: Optional[int] = None
    use_tls: Optional[bool] = None
    use_ssl: Optional[bool] = None
    username: Optional[str] = None
    password: Optional[str] = None
    sender_email: Optional[str] = None
    sender_name: Optional[str] = None
    updated_at: Optional[datetime] = None