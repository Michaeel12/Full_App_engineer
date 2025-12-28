import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session
from database import get_session
from crud.user import (
    create_user,
    get_user_by_username,
    get_user_by_email
)
from schemas.user import UserCreate, UserRead, TokenResponse
from auth.security import verify_password
from auth.jwt import create_access_token
from auth.dependencies import get_current_user
from fastapi.security import OAuth2PasswordRequestForm

logger = logging.getLogger(__name__)

auth_router = APIRouter()

@auth_router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register_user(user: UserCreate, db: Session = Depends(get_session)):
    existing_user = get_user_by_username(db, user.username)
    if existing_user:
        logger.warning(f"Registration failed: user {user.username} already exists.")
        raise HTTPException(status_code=400, detail="Username already exists")
    
    existing_email = get_user_by_email(db, user.email)
    if existing_email:
        logger.warning(f"Registration failed: email {user.email} is already registered.")
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = create_user(db, user.username, user.email, user.password, user.full_name)
    logger.info(f"New user registered: {user.username} ({user.email})")
    return new_user

@auth_router.post("/login", response_model=TokenResponse)
def login_user(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_session)):
    db_user = get_user_by_username(db, form_data.username)
    if not db_user:
        logger.warning(f"Failed login attempt: {form_data.username}")
        raise HTTPException(status_code=401, detail="User does not exist")
    if not db_user.is_active:
        logger.warning(f"Login attempt for inactive user: {form_data.username}")
        raise HTTPException(status_code=403, detail="User is inactive")
    if not verify_password(form_data.password, db_user.password):
        logger.warning(f"Incorrect password for user: {form_data.username}")
        raise HTTPException(status_code=401, detail="Incorrect password")    

    token = create_access_token(data={"sub": db_user.username, "id": db_user.id})
    logger.info(f"User logged in: {form_data.username}")
    return {"access_token": token, "token_type": "bearer", "is_admin": db_user.is_admin}

@auth_router.get("/me", response_model=UserRead)
def read_current_user(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_session)
):
    logger.info(f"Fetched current user data: {current_user.username}")
    
    # Przygotuj dane użytkownika z uprawnieniami
    user_data = {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "is_admin": current_user.is_admin,
        "is_active": current_user.is_active,
        "department": current_user.department,
        "groups": [{"id": g.id, "name": g.name} for g in current_user.groups] if current_user.groups else [],
        "permissions": None
    }
    
    # Dodaj uprawnienia jeśli istnieją
    if current_user.permissions:
        user_data["permissions"] = {
            "can_create_ticket": current_user.permissions.can_create_ticket,
            "can_view_ticket": current_user.permissions.can_view_ticket,
            "can_edit_ticket": current_user.permissions.can_edit_ticket,
            "can_delete_ticket": current_user.permissions.can_delete_ticket,
            "can_assign_ticket": current_user.permissions.can_assign_ticket,
            "can_add_guides": current_user.permissions.can_add_guides,
            "can_change_password": current_user.permissions.can_change_password,
            "can_change_username": current_user.permissions.can_change_username,
            "can_see_IP_address": current_user.permissions.can_see_IP_address,
            "can_add_group_tickets": current_user.permissions.can_add_group_tickets,
            "can_view_SLA": current_user.permissions.can_view_SLA
        }
    
    return user_data
