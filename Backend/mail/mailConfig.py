import os
from sqlmodel import Session, select
from models.mailconfig import MailConfig
from database import engine
from typing import Optional

def get_mail_config():
    try:
        with Session(engine) as db:
            statement = select(MailConfig).order_by(MailConfig.created_at.desc())
            mail = db.exec(statement).first()
            
            mailConf = {
                "MAIL_SERVER": os.getenv("MAIL_SERVER", mail.smtp_server if mail else ""),
                "MAIL_PORT": int(os.getenv("MAIL_PORT", str(mail.smtp_port) if mail else "587")),
                "MAIL_USERNAME": os.getenv("MAIL_USERNAME", mail.username if mail else ""),
                "MAIL_PASSWORD": os.getenv("MAIL_PASSWORD", mail.password if mail else ""),
                "MAIL_FROM": os.getenv("MAIL_FROM", mail.sender_email if mail else ""),
                "MAIL_FROM_NAME": os.getenv("MAIL_FROM_NAME", mail.sender_name if mail and mail.sender_name else ""),
                "MAIL_USE_TLS": os.getenv("MAIL_USE_TLS", str(mail.use_tls).lower() if mail else "true").lower() == "true",
                "MAIL_USE_SSL": os.getenv("MAIL_USE_SSL", str(mail.use_ssl).lower() if mail else "false").lower() == "true"  
            }
            return mailConf
    except Exception as e:
        print(f"Error retrieving mail configuration: {str(e)}")
        return {
            "MAIL_SERVER": os.getenv("MAIL_SERVER", ""),
            "MAIL_PORT": int(os.getenv("MAIL_PORT", "587")),
            "MAIL_USERNAME": os.getenv("MAIL_USERNAME", ""),
            "MAIL_PASSWORD": os.getenv("MAIL_PASSWORD", ""),
            "MAIL_FROM": os.getenv("MAIL_FROM", ""),
            "MAIL_FROM_NAME": os.getenv("MAIL_FROM_NAME", ""),
            "MAIL_USE_TLS": os.getenv("MAIL_USE_TLS", "true").lower() == "true",
            "MAIL_USE_SSL": os.getenv("MAIL_USE_SSL", "false").lower() == "true"  
        }
