from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from database import get_session
from crud.comment import (
    create_new_comment, 
    get_comment_by_id, 
    get_comments_by_ticket_id,
    get_comments_by_user_id,
    update_comment, 
    delete_comment
)
from crud.ticket import get_ticket_by_id
from auth.dependencies import get_current_user
from schemas.comment import CommentCreate, CommentRead, CommentUpdate, CommentWithUser
from models.user import User
from typing import List
import logging

logger = logging.getLogger(__name__)

comment_router = APIRouter()

@comment_router.post("/create", response_model=CommentRead)
def create_comment_endpoint(
    comment_data: CommentCreate, 
    db: Session = Depends(get_session), 
    current_user: User = Depends(get_current_user)
):
    ticket = get_ticket_by_id(db, comment_data.ticket_id)
    if not ticket:
        logger.warning(f"Ticket not found: {comment_data.ticket_id}")
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    new_comment = create_new_comment(
        db=db,
        content=comment_data.content,
        ticket_id=comment_data.ticket_id,
        user_id=current_user.id
    )
    logger.info(f"New comment created: {new_comment.id} for ticket {comment_data.ticket_id}")
    return new_comment

@comment_router.get("/{comment_id}", response_model=CommentRead)
def get_comment_endpoint(comment_id: int, db: Session = Depends(get_session)):
    comment = get_comment_by_id(db, comment_id)
    if not comment:
        logger.warning(f"Comment not found: {comment_id}")
        raise HTTPException(status_code=404, detail="Comment not found")
    logger.info(f"Fetched comment: {comment.id}")
    return comment

@comment_router.get("/ticket/{ticket_id}", response_model=List[CommentWithUser])
def get_comments_by_ticket_endpoint(ticket_id: int, db: Session = Depends(get_session)):
    ticket = get_ticket_by_id(db, ticket_id)
    if not ticket:
        logger.warning(f"Ticket not found: {ticket_id}")
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    comments = get_comments_by_ticket_id(db, ticket_id)
    
    enriched_comments = []
    for comment in comments:
        comment_dict = comment.__dict__.copy()
        if comment.user:
            comment_dict['user'] = {
                'id': comment.user.id,
                'username': comment.user.username,
                'full_name': comment.user.full_name,
                'is_admin': comment.user.is_admin
            }
        enriched_comments.append(comment_dict)
    
    logger.info(f"Fetched {len(comments)} comments for ticket {ticket_id}")
    return enriched_comments

@comment_router.get("/user/{user_id}", response_model=List[CommentRead])
def get_comments_by_user_endpoint(
    user_id: int, 
    db: Session = Depends(get_session), 
    current_user: User = Depends(get_current_user)
):
    if current_user.id != user_id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to access comments of user {user_id}")
        raise HTTPException(status_code=403, detail="You do not have permission to access these comments")
    
    comments = get_comments_by_user_id(db, user_id)
    logger.info(f"Fetched {len(comments)} comments for user {user_id}")
    return comments

@comment_router.put("/{comment_id}", response_model=CommentRead)
def update_comment_endpoint(
    comment_id: int, 
    comment_data: CommentUpdate, 
    db: Session = Depends(get_session), 
    current_user: User = Depends(get_current_user)
):
    comment = get_comment_by_id(db, comment_id)
    if not comment:
        logger.warning(f"Comment not found for update: {comment_id}")
        raise HTTPException(status_code=404, detail="Comment not found")
    
    if comment.user_id != current_user.id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to update a comment they do not own: {comment_id}")
        raise HTTPException(status_code=403, detail="You do not have permission to update this comment")
    
    updated_comment = update_comment(
        db=db,
        comment_id=comment_id,
        content=comment_data.content
    )
    
    logger.info(f"Comment updated: {updated_comment.id}")
    return updated_comment

@comment_router.delete("/{comment_id}", response_model=dict)
def delete_comment_endpoint(
    comment_id: int, 
    db: Session = Depends(get_session), 
    current_user: User = Depends(get_current_user)
):
    comment = get_comment_by_id(db, comment_id)
    if not comment:
        logger.warning(f"Comment not found for deletion: {comment_id}")
        raise HTTPException(status_code=404, detail="Comment not found")
    
    if comment.user_id != current_user.id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to delete a comment they do not own: {comment_id}")
        raise HTTPException(status_code=403, detail="You do not have permission to delete this comment")
    
    if delete_comment(db, comment_id):
        logger.info(f"Comment deleted: {comment_id}")
        return {"message": "Comment deleted successfully"}
    else:
        logger.error(f"Failed to delete comment: {comment_id}")
        raise HTTPException(status_code=500, detail="Failed to delete comment")
