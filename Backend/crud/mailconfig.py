from sqlmodel import Session, select, update, delete
from models.mailconfig import MailConfig
from typing import Optional

def get_mail_config(db: Session) -> Optional[MailConfig]:
    statement = select(MailConfig).order_by(MailConfig.created_at.desc())
    return db.exec(statement).first()

def create_or_update_mail_config(db: Session, smtp_server: str, smtp_port: int, use_tls: bool, use_ssl: bool, username: str, password: str, sender_email: str, sender_name: Optional[str] = None) -> MailConfig:

    existing_config = get_mail_config(db)
    
    if existing_config:
        
        return update_mail_config(
            db, 
            smtp_server=smtp_server, 
            smtp_port=smtp_port, 
            use_tls=use_tls,
            use_ssl=use_ssl, 
            username=username, 
            password=password, 
            sender_email=sender_email,
            sender_name=sender_name
        )
    else:
       
        new_config = MailConfig(
            smtp_server=smtp_server, 
            smtp_port=smtp_port, 
            use_tls=use_tls,
            use_ssl=use_ssl, 
            username=username, 
            password=password, 
            sender_email=sender_email,
            sender_name=sender_name
        )
        db.add(new_config)
        db.commit()
        db.refresh(new_config)
        return new_config

def update_mail_config(db: Session, smtp_server: Optional[str] = None, smtp_port: Optional[int] = None, use_tls: Optional[bool] = None, use_ssl: Optional[bool] = None, username: Optional[str] = None, password: Optional[str] = None, sender_email: Optional[str] = None, sender_name: Optional[str] = None) -> Optional[MailConfig]:
    config = get_mail_config(db)
    if not config:
        return None
    
    update_values = {}
    if smtp_server is not None:
        update_values['smtp_server'] = smtp_server
    if smtp_port is not None:
        update_values['smtp_port'] = smtp_port
    if use_tls is not None:
        update_values['use_tls'] = use_tls
    if use_ssl is not None:
        update_values['use_ssl'] = use_ssl
    if username is not None:
        update_values['username'] = username
    if password is not None:
        update_values['password'] = password
    if sender_email is not None:
        update_values['sender_email'] = sender_email
    if sender_name is not None:
        update_values['sender_name'] = sender_name
    
    if update_values:
        statement = (
            update(MailConfig)
            .where(MailConfig.id == config.id)
            .values(**update_values)
        )
        db.exec(statement)
        db.commit()
    
    return get_mail_config(db)

def delete_mail_config(db: Session) -> bool:
    config = get_mail_config(db)
    if config:
        db.delete(config)
        db.commit()
        return True
    return False

