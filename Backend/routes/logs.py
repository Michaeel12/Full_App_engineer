from crud.logs import read_log_file
from fastapi import APIRouter, Depends
from sqlmodel import Session
from database import get_session

logs_router = APIRouter()

@logs_router.get("/view-log", response_model=str)
def view_log_file(db: Session = Depends(get_session)):
    log_content = read_log_file()
    return log_content