from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List, Any

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: Optional[str] = "employee"
    is_admin: Optional[bool] = False
    is_active: Optional[bool] = True
    department: Optional[str] = None  

class UserUpdateAdmin(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None
    role: Optional[str] = "employee"
    is_admin: Optional[bool] = False
    is_active: Optional[bool] = True
    password: Optional[str] = None  
    department: Optional[str] = None  

class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    username: str
    email: EmailStr
    full_name:  Optional[str] = None
    role: str
    is_admin: bool
    is_active: bool
    department: Optional[str] = None
    groups: List[Any] = []
    permissions: Optional[Any] = None



class UserLogin(BaseModel):
    username: Optional[str] = None
    email:  Optional[EmailStr] = None
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str

class PasswordUpdate(BaseModel):
    password: str

class UserUpdateInfo(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None