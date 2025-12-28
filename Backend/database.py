from sqlmodel import SQLModel, create_engine, Session
from models.user import User
from models.ticket import Ticket
from models.comment import Comment

DATABASE_URL = "sqlite:///ticketapp.db"
engine = create_engine(DATABASE_URL, echo=True)

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session