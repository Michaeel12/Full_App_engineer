from sqlmodel import Session, select, update, delete
from models.comment import Comment
from models.user import User
from models.ticket import Ticket
from mail.sendmail import send_comment_notification
from typing import List
import logging

logger = logging.getLogger(__name__)


def create_new_comment(db: Session, content: str, ticket_id: int, user_id: int) -> Comment:
    new_comment = Comment(content=content, ticket_id=ticket_id, user_id=user_id)
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    
    ticket_statement = select(Ticket).where(Ticket.id == ticket_id)
    ticket = db.exec(ticket_statement).first()
    
    if ticket:

        if ticket.user_id:
            author_statement = select(User).where(User.id == ticket.user_id)
            ticket.author = db.exec(author_statement).first()
        
        if ticket.assignee_id:
            assignee_statement = select(User).where(User.id == ticket.assignee_id)
            ticket.assignee = db.exec(assignee_statement).first()
        
        comment_author_statement = select(User).where(User.id == user_id)
        comment_author = db.exec(comment_author_statement).first()
        
        if comment_author:
            comment_author_name = comment_author.full_name or comment_author.username
            
            send_comment_notification(ticket, new_comment, comment_author_name)
    
    return new_comment

def get_comment_by_id(db: Session, comment_id: int) -> Comment:
    statement = select(Comment).where(Comment.id == comment_id)
    comment = db.exec(statement).first()
    return comment

def get_comments_by_ticket_id(db: Session, ticket_id: int) -> List[Comment]:
    statement = (
        select(Comment)
        .join(User, Comment.user_id == User.id, isouter=True)
        .where(Comment.ticket_id == ticket_id)
        .order_by(Comment.created_at.asc())
    )
    comments = db.exec(statement).all()
    
    for comment in comments:
        if comment.user_id:
            user_statement = select(User).where(User.id == comment.user_id)
            user = db.exec(user_statement).first()
            comment.user = user
    
    return comments

def get_comments_by_user_id(db: Session, user_id: int) -> List[Comment]:
    statement = select(Comment).where(Comment.user_id == user_id).order_by(Comment.created_at.desc())
    comments = db.exec(statement).all()
    return comments

def update_comment(db: Session, comment_id: int, content: str = None) -> Comment:
    statement = (
        update(Comment)
        .where(Comment.id == comment_id)
        .values(content=content)
    )
    db.exec(statement)
    db.commit()
    return get_comment_by_id(db, comment_id)

def delete_comment(db: Session, comment_id: int) -> bool:
    statement = delete(Comment).where(Comment.id == comment_id)
    result = db.exec(statement)
    db.commit()
    return result.rowcount > 0
