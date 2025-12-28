from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from database import get_session

from crud.group import (
    create_new_group,
    get_group_by_id,
    get_all_groups,
    update_group as crud_update_group,
    delete_group as crud_delete_group,
    add_users_to_group
)
from models.user import User
from schemas.group import GroupCreate, GroupRead, GroupUpdate
from auth.dependencies import get_current_user, require_admin
from typing import List
from crud.user import get_user_by_id

group_router = APIRouter()

@group_router.post("/create", response_model=GroupRead)
def create_group(group: GroupCreate, db: Session = Depends(get_session)):
    return create_new_group(db, **group.dict())

@group_router.get("/{group_id}", response_model=GroupRead)
def read_group(group_id: int, db: Session = Depends(get_session)):
    group = get_group_by_id(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group

@group_router.get("/", response_model=List[GroupRead])
def read_groups(db: Session = Depends(get_session)):
    return get_all_groups(db)

@group_router.put("/{group_id}", response_model=GroupRead)
def update_group_endpoint(group_id: int, group: GroupUpdate, db: Session = Depends(get_session)):
    updated_group = crud_update_group(db, group_id, **group.dict())
    if not updated_group:
        raise HTTPException(status_code=404, detail="Group not found")
    return updated_group

@group_router.delete("/{group_id}", response_model=bool)
def delete_group_endpoint(group_id: int, db: Session = Depends(get_session)):
    return crud_delete_group(db, group_id)

@group_router.post("/{group_id}/add-users", response_model=bool)
def add_users_endpoint(
    group_id: int, 
    user_ids: List[int], 
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin)
):
    try:
        # Sprawdź czy grupa istnieje
        group = get_group_by_id(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="Group not found")
        
        # Pobierz użytkowników po ID
        users = []
        for user_id in user_ids:
            user = get_user_by_id(db, user_id)
            if not user:
                raise HTTPException(status_code=404, detail=f"User with id {user_id} not found")
            users.append(user)
        
        # Dodaj użytkowników do grupy
        result = add_users_to_group(db, group_id, users)
        
        if not result:
            raise HTTPException(status_code=400, detail="Failed to add users to group")
            
        return True
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Endpoint do pobierania użytkowników w grupie
@group_router.get("/{group_id}/users", response_model=List[dict])
def get_group_users(
    group_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    try:
        from crud.group import get_users_in_group
        
        # Sprawdź czy grupa istnieje
        group = get_group_by_id(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="Group not found")
        
        users = get_users_in_group(db, group_id)

        return [
            {
                "id": user.id,
                "username": user.username,
                "full_name": user.full_name,
                "email": user.email,
                "role": user.role,
                "is_active": user.is_active,
                "groups": [group.id for group in user.groups]
            }
            for user in users
        ]
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching group users: {str(e)}")

# Endpoint do usuwania użytkownika z grupy
@group_router.delete("/{group_id}/remove-user/{user_id}", response_model=bool)
def remove_user_from_group_endpoint(
    group_id: int,
    user_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin)
):
  
    try:
        from crud.group import remove_user_from_group
        
        group = get_group_by_id(db, group_id)
        if not group:
            raise HTTPException(status_code=404, detail="Group not found")
        
        user = get_user_by_id(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        if group not in user.groups:
            raise HTTPException(status_code=400, detail="User is not in this group")

        result = remove_user_from_group(db, user_id, group_id)
        
        if not result:
            raise HTTPException(status_code=400, detail="Failed to remove user from group")
            
        return True
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error removing user from group: {str(e)}")
