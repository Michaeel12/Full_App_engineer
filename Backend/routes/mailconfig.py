import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from database import get_session
from typing import List, Optional
from auth.dependencies import get_current_user, require_admin
from crud.mailconfig import get_mail_config, create_or_update_mail_config, update_mail_config, delete_mail_config
from mail.sendmail import test_smtp_connection
from schemas.mailconfig import MailConfigUpdate, MailConfigRead, MailConfigCreate

logger = logging.getLogger(__name__)

mailconfig_router = APIRouter()


@mailconfig_router.get("/", response_model=MailConfigRead)
def read_mail_config(db: Session = Depends(get_session)):
    config = get_mail_config(db)
    if not config:
        raise HTTPException(status_code=404, detail="Mail configuration not found")
    return config

@mailconfig_router.get("/test")
def test_mail_config_endpoint(
    db: Session = Depends(get_session),
    current_user = Depends(require_admin)
):
    config = get_mail_config(db)
    if not config:
        raise HTTPException(status_code=404, detail="Mail configuration not found")
    
    try:
        result = test_smtp_connection()
        if result:
            logger.info(f"Test mail connection successful by user {current_user.username}")
            return {"message": "Test mail connection successful"}
        else:
            logger.error(f"Test mail connection failed by user {current_user.username}")
            raise HTTPException(status_code=500, detail="SMTP connection test failed")
    except Exception as e:
        logger.error(f"Error testing mail connection: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error testing mail connection: {str(e)}")

@mailconfig_router.post("/", response_model=MailConfigRead)
def create_or_update_mail_config_endpoint(
    mail_config: MailConfigCreate,
    db: Session = Depends(get_session),
    current_user = Depends(require_admin)
):
    try:
        config = create_or_update_mail_config(
            db,
            smtp_server=mail_config.smtp_server,
            smtp_port=mail_config.smtp_port,
            use_tls=mail_config.use_tls,
            use_ssl=mail_config.use_ssl,
            username=mail_config.username,
            password=mail_config.password,
            sender_email=mail_config.sender_email,
            sender_name=mail_config.sender_name
        )
        logger.info(f"Mail configuration created/updated by user {current_user.username}")
        return config
    except Exception as e:
        logger.error(f"Error creating/updating mail config: {str(e)}")
        raise HTTPException(status_code=500, detail="Error creating/updating mail configuration")

@mailconfig_router.put("/", response_model=MailConfigRead)
def update_mail_config_endpoint(
    mail_config: MailConfigUpdate,
    db: Session = Depends(get_session),
    current_user = Depends(require_admin)
):
    config = update_mail_config(
        db,
        smtp_server=mail_config.smtp_server,
        smtp_port=mail_config.smtp_port,
        use_tls=mail_config.use_tls,
        use_ssl=mail_config.use_ssl,
        username=mail_config.username,
        password=mail_config.password,
        sender_email=mail_config.sender_email,
        sender_name=mail_config.sender_name
    )
    
    if not config:
        raise HTTPException(status_code=404, detail="Mail configuration not found")
    
    logger.info(f"Mail configuration updated by user {current_user.username}")
    return config

@mailconfig_router.delete("/")
def delete_mail_config_endpoint(
    db: Session = Depends(get_session),
    current_user = Depends(require_admin)
):
    success = delete_mail_config(db)
    
    if not success:
        raise HTTPException(status_code=404, detail="Mail configuration not found")
    
    logger.info(f"Mail configuration deleted by user {current_user.username}")
    return {"message": "Mail configuration deleted successfully"}