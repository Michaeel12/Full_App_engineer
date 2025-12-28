import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from database import get_session
from crud.user import (
    create_user,
    get_user_by_username,
    get_user_by_email,
    get_me_info,
    get_user_by_id,
    update_user,
    delete_user,
    get_all_users,
    update_user_password,
    update_user_info as crud_update_user_info,
    update_user_info_for_admin as crud_update_user_info_for_admin
)
from schemas.user import UserCreate, UserRead, UserLogin, TokenResponse, UserUpdateAdmin, PasswordUpdate, UserUpdateInfo
from auth.security import verify_password
from auth.jwt import create_access_token
from auth.dependencies import get_current_user, require_admin
from fastapi.security import OAuth2PasswordRequestForm
from typing import List

logger = logging.getLogger(__name__)

user_router = APIRouter()


@user_router.get("/all", response_model=List[UserRead])
def get_allusers(db: Session = Depends(get_session), current_user: UserRead = Depends(require_admin)):
    logger.info(f"Admin {current_user.username} fetched all users.")
    users = get_all_users(db)
    return users

@user_router.get("/infoaboutme", response_model=UserRead)
def get_current_user_info(
    db: Session = Depends(get_session),
    current_user: UserRead = Depends(get_current_user)
):
    user_info = get_me_info(db=db, user_id=current_user.id)
    if not user_info:
        logger.warning(f"User {current_user.username} not found.")
        raise HTTPException(status_code=404, detail="User not found")
    logger.info(f"Fetched current user data: {current_user.username}")
    return user_info

@user_router.post("/change-password", response_model=dict)
def change_password(
    old_password: str,
    new_password: str,
    db: Session = Depends(get_session),
    current_user: UserRead = Depends(get_current_user)
):
    user = get_user_by_id(db, current_user.id)

    if not user:
        logger.warning(f"User {current_user.username} not found.")
        raise HTTPException(status_code=404, detail="User not found")

    if not verify_password(old_password, user.password):
        logger.warning(f"Incorrect password for user: {current_user.username}")
        raise HTTPException(status_code=401, detail="Incorrect password")
    if old_password == new_password:
        logger.warning(f"User {current_user.username} tried to change password to the same value.")
        raise HTTPException(status_code=400, detail="New password cannot be the same as the old password")
    update_user_password(db, user.id, new_password)
    logger.info(f"User {current_user.username} changed their password.")
    return {"detail": "Password changed successfully"}

@user_router.post("/update-info", response_model=UserRead)
def update_user_info_endpoint(
    user_data: UserUpdateInfo,
    db: Session = Depends(get_session),
    current_user: UserRead = Depends(get_current_user)
):
    updated_user = crud_update_user_info(
        db=db,
        user_id=current_user.id,
        username=current_user.username,
        email=user_data.email,
        full_name=user_data.full_name
    )
    if not updated_user:
        logger.warning(f"User {current_user.username} not found during update.")
        raise HTTPException(status_code=404, detail="User not found")
    logger.info(f"User {current_user.username} updated their information.")
    return updated_user

@user_router.put("/update-info-for-admin", response_model=UserRead)
def update_user_info_for_admin(
    user_id: int,
    user_data: UserUpdateAdmin,
    db: Session = Depends(get_session),
    current_user: UserRead = Depends(require_admin)
):
    updated_user = crud_update_user_info_for_admin(
        db=db,
        user_id=user_id,
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        is_admin=user_data.is_admin,
        is_active=user_data.is_active,
        role=user_data.role,
        department=user_data.department
    )
    if not updated_user:
        logger.warning(f"Admin {current_user.username} tried to update non-existent user with id {user_id}.")
        raise HTTPException(status_code=404, detail="User not found")
  
    logger.info(f"Admin {current_user.username} updated user with id {user_id}.")
    return updated_user

@user_router.put("/update-info-for-admin-password", response_model=UserRead)
def update_user_info_for_admin_password(
    user_id: int,
    password_data: PasswordUpdate,
    db: Session = Depends(get_session),
    current_user: UserRead = Depends(require_admin)
):
    user = get_user_by_id(db, user_id)
    if not user:
        logger.warning(f"Admin {current_user.username} tried to update non-existent user with id {user_id}.")
        raise HTTPException(status_code=404, detail="User not found")

    update_user_password(db, user.id, password_data.password)
    logger.info(f"Admin {current_user.username} updated password for user with id {user_id}.")
    return user


@user_router.get("/{user_id}", response_model=UserRead)
def get_user(user_id: int, db: Session = Depends(get_session), current_user: UserRead = Depends(require_admin)):
    user = get_user_by_id(db, user_id)
    if not user:
        logger.warning(f"Admin {current_user.username} tried to fetch non-existent user with id {user_id}.")
        raise HTTPException(status_code=404, detail="User not found")
    logger.info(f"Admin {current_user.username} fetched user with id {user_id}.")
    return user

@user_router.put("/{user_id}", response_model=UserRead)
def update_user_info(user_id: int, user: UserCreate, db: Session = Depends(get_session), current_user: UserRead = Depends(require_admin)):
    existing_user = get_user_by_id(db, user_id)
    if not existing_user:
        logger.warning(f"Admin {current_user.username} tried to update non-existent user with id {user_id}.")
        raise HTTPException(status_code=404, detail="User not found")
    
    updated_user = update_user(db, user_id, user.username, user.email, user.full_name)
    logger.info(f"Admin {current_user.username} updated user with id {user_id}.")
    return updated_user


@user_router.delete("/{user_id}", response_model=dict)
def delete_user_info(user_id: int, db: Session = Depends(get_session), current_user: UserRead = Depends(require_admin)):
    success = delete_user(db, user_id)
    if not success:
        logger.warning(f"Admin {current_user.username} tried to delete non-existent user with id {user_id}.")
        raise HTTPException(status_code=404, detail="User not found")
    logger.info(f"Admin {current_user.username} deleted user with id {user_id}.")
    return {"detail": "User deleted successfully"}




