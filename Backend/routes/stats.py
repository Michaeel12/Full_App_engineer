import logging
from sqlmodel import Session
from database import get_session
from crud.stats import (
    get_ticket_status_counts,
    get_open_tickets_count,
    get_ticket_priority_counts,
    get_resolved_tickets_count,
    get_resolved_ticket_times,
    get_group_tickets_count,
    get_tickets_by_category,
    get_reolved_ticket_by_user,
    get_tickets_per_user,
    get_tickets_by_status,
    get_assigned_tickets_per_user
)
from typing import Dict
from fastapi import APIRouter, Depends, Form

stats_router = APIRouter()
logger = logging.getLogger(__name__)


@stats_router.get("/ticket-status-counts", response_model=Dict[str, int])
def ticket_status_counts(db: Session = Depends(get_session)):
    counts = get_ticket_status_counts(db)
    logger.info("Fetched ticket status counts")
    return counts

@stats_router.get("/open-tickets-count", response_model=int)
def open_tickets_count(db: Session = Depends(get_session)):
    count = get_open_tickets_count(db)
    logger.info("Fetched open tickets count")
    return count

@stats_router.get("/ticket-priority-counts", response_model=Dict[str, int])
def ticket_priority_counts(db: Session = Depends(get_session)):
    counts = get_ticket_priority_counts(db)
    logger.info("Fetched ticket priority counts")
    return counts

@stats_router.get("/resolved-tickets-count", response_model=int)
def resolved_tickets_count(db: Session = Depends(get_session)):
    count = get_resolved_tickets_count(db)
    logger.info("Fetched resolved tickets count")
    return count

@stats_router.get("/resolved-ticket-times", response_model=Dict[int, float])
def resolved_ticket_times(db: Session = Depends(get_session)):
    times = get_resolved_ticket_times(db)
    logger.info("Fetched resolved ticket times")
    return times

@stats_router.get("/group-tickets-count", response_model=Dict[str, int])
def group_tickets_count(db: Session = Depends(get_session)):
    counts = get_group_tickets_count(db)
    logger.info("Fetched group tickets count")
    return counts

@stats_router.get("/tickets-by-category", response_model=Dict[str, int])
def tickets_by_category(db: Session = Depends(get_session)):
    counts = get_tickets_by_category(db)
    logger.info("Fetched tickets by category counts")
    return counts

@stats_router.get("/resolved-tickets-per-user", response_model=Dict[str, int])
def resolved_tickets_per_user(db: Session = Depends(get_session)):
    counts = get_reolved_ticket_by_user(db)
    logger.info("Fetched resolved tickets per user")
    return counts

@stats_router.get("/tickets-per-user", response_model=Dict[str, int])
def tickets_per_user(db: Session = Depends(get_session)):
    counts = get_tickets_per_user(db)
    logger.info("Fetched tickets per user")
    return counts

@stats_router.get("/tickets-by-status", response_model=int)
def tickets_by_status(status: str = Form(...), db: Session = Depends(get_session)):
    count = get_tickets_by_status(db, status)
    logger.info(f"Fetched tickets count for status: {status}")
    return count

@stats_router.get("/assigned-tickets-per-user", response_model=Dict[str, int])
def assigned_tickets_per_user(db: Session = Depends(get_session)):
    counts = get_assigned_tickets_per_user(db)
    logger.info("Fetched assigned tickets per user")
    return counts
