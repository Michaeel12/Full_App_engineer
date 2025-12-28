from fastapi import FastAPI
from routes.auth import auth_router
from routes.user import user_router
from routes.ticket import ticket_router
from routes.comment import comment_router
from routes.ticketattachment import ticketattachment_router
from routes.group import group_router
from routes.guide import guide_router       
from routes.ticket_template import ticket_template_router
from routes.stats import stats_router
from routes.userpermissions import userpermissions_router
from routes.logs import logs_router
from routes.mailconfig import mailconfig_router
from fastapi.middleware.cors import CORSMiddleware

from database import create_db_and_tables, get_session
from models.user import User
from models.userpermissions import UserPermissions
from models.group import Group
from auth.security import hash_password
import logging
import os

# Konfiguracja loggera
log_file_path = os.path.join(os.path.dirname(__file__), "app.log")
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_file_path, encoding='utf-8'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)



app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # Zezwala na żądania z DOWOLNEJ domeny (*) 
    allow_credentials=True,     # Pozwala wysyłać cookies/tokeny autoryzacji
    allow_methods=["*"],        # Zezwala na wszystkie metody HTTP (GET, POST, PUT, DELETE...)
    allow_headers=["*"],        # Zezwala na wszystkie nagłówki HTTP
)

create_db_and_tables()  # Inicjalizacja bazy danych przy starcie aplikacji


def create_default_admin():
    try:
        db = next(get_session())
        
        # Sprawdź czy admin już istnieje
        existing_admin = db.query(User).filter(User.username == "admin").first()
        
        if not existing_admin:
            # Utwórz administratora
            hashed_password = hash_password("admin")
            admin_user = User(
                username="admin",
                password=hashed_password,
                email="admin@example.com",
                full_name="Administrator",
                is_active=True,
                is_admin=True,
                is_superuser=True,
                role="administrator"
            )
            
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)


            user_permissions = UserPermissions(
                user_id=admin_user.id,
                can_create_ticket=True,
                can_view_ticket=True,
                can_edit_ticket=True,
                can_delete_ticket=True,
                can_assign_ticket=True,
                can_add_guides=True,
                can_change_password=True,
                can_change_username=True,
                can_see_IP_address=True,
                can_add_group_tickets=True,
                can_view_SLA=True
            )

            db.add(user_permissions)
            db.commit()
            db.refresh(user_permissions)

            logger.info("Utworzono administratora:")
            logger.info("Login: admin")
            logger.info("Hasło: admin")
            logger.info("Email: admin@example.com")
        else:
            logger.info("Administrator już istnieje w systemie")
            
        db.close()
        
    except Exception as e:
        logger.error(f"Błąd podczas tworzenia administratora: {e}")


create_default_admin()

# Rejestracja routerów: auth_router (autentykacja) i user_router (admin/user endpoints)
app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(user_router, prefix="/users", tags=["users"])
app.include_router(ticket_router, prefix="/tickets", tags=["tickets"])
app.include_router(comment_router, prefix="/comments", tags=["comments"])
app.include_router(ticketattachment_router, prefix="/ticketattachments", tags=["ticketattachments"])
app.include_router(group_router, prefix="/groups", tags=["groups"])
app.include_router(guide_router, prefix="/guides", tags=["guides"])
app.include_router(ticket_template_router, prefix="/ticket-templates", tags=["ticket-templates"])
app.include_router(stats_router, prefix="/stats", tags=["stats"])
app.include_router(userpermissions_router, prefix="/permissions", tags=["permissions"])
app.include_router(logs_router, prefix="/logs", tags=["logs"])
app.include_router(mailconfig_router, prefix="/mailconfig", tags=["mailconfig"])
@app.get("/")
def read_root():
    return {"message": "Hello from FastAPI root"}

