from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from typing import Optional
from models.userpermissions import UserPermissions
from models.user import User
from database import get_session
from crud.userpermissions import get_user_permissions, update_user_permissions
from auth.dependencies import get_current_user
from pydantic import BaseModel


userpermissions_router = APIRouter()


class PermissionsUpdate(BaseModel):
    can_create_ticket: Optional[bool] = None
    can_view_ticket: Optional[bool] = None
    can_edit_ticket: Optional[bool] = None
    can_delete_ticket: Optional[bool] = None
    can_assign_ticket: Optional[bool] = None
    can_add_guides: Optional[bool] = None
    can_change_password: Optional[bool] = None
    can_change_username: Optional[bool] = None
    can_see_IP_address: Optional[bool] = None
    can_add_group_tickets: Optional[bool] = None
    can_view_SLA: Optional[bool] = None


@userpermissions_router.get("/me", response_model=Optional[UserPermissions])
def read_my_permissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session)
):
    """Pobierz uprawnienia aktualnie zalogowanego użytkownika"""
    permissions = get_user_permissions(db, current_user.id)
    if not permissions:
        raise HTTPException(status_code=404, detail="User permissions not found")
    return permissions


@userpermissions_router.get("/{user_id}", response_model=Optional[UserPermissions])
def read_user_permissions(user_id: int, db: Session = Depends(get_session)):
    permissions = get_user_permissions(db, user_id)
    if not permissions:
        raise HTTPException(status_code=404, detail="User permissions not found")
    return permissions


@userpermissions_router.patch("/{user_id}", response_model=UserPermissions)
def update_permissions(
    user_id: int, 
    permissions_data: PermissionsUpdate,
    db: Session = Depends(get_session)
):
    updates = {k: v for k, v in permissions_data.dict().items() if v is not None}
    
    updated_permissions = update_user_permissions(db, user_id, **updates)
    
    if not updated_permissions:
        raise HTTPException(status_code=404, detail="User permissions not found")
    
    return updated_permissions


@userpermissions_router.get("/edit/{user_id}", response_model=Optional[UserPermissions])
def edit_user_permissions(user_id: int, db: Session = Depends(get_session)):
    permissions = get_user_permissions(db, user_id)
    if not permissions:
        raise HTTPException(status_code=404, detail="User permissions not found")
    return permissions
