from sqlmodel import Session, select, update, delete
from models.guide import Guide
from typing import List, Optional


def create_guide(db: Session, title: str, content_type: str, created_by_id: int, files: Optional[str] = None, file_extension: Optional[str] = None, size: Optional[int] = None, duration: Optional[int] = None) -> Guide:
    new_guide = Guide(title=title, content_type=content_type, created_by_id=created_by_id, files=files, file_extension=file_extension, size=size, duration=duration)
    db.add(new_guide)
    db.commit()
    db.refresh(new_guide)
    return new_guide

def get_guide_by_id(db: Session, guide_id: int) -> Guide:
    statement = select(Guide).where(Guide.id == guide_id)
    guide = db.exec(statement).first()
    return guide

def get_all_guides(db: Session) -> List[Guide]:
    statement = select(Guide).order_by(Guide.created_at.desc())
    guides = db.exec(statement).all()
    return guides

def get_guides_by_user_id(db: Session, user_id: int) -> List[Guide]:
    statement = select(Guide).where(Guide.created_by_id == user_id).order_by(Guide.created_at.desc())
    guides = db.exec(statement).all()
    return guides

def delete_guide(db: Session, guide_id: int) -> bool:
    statement = delete(Guide).where(Guide.id == guide_id)
    result = db.exec(statement)
    db.commit()
    return result.rowcount > 0
def update_guide(db: Session, guide_id: int, title: str = None, content_type: str = None, files: str = None, file_extension: str = None, size: int = None, duration: int = None, updated_at: str = None) -> Guide:
    guide = get_guide_by_id(db, guide_id)
    if not guide:
        return None
    
    update_values = {}
    
    if title is not None:
        update_values['title'] = title
    if content_type is not None:
        update_values['content_type'] = content_type
    if files is not None:
        update_values['files'] = files
    if file_extension is not None:
        update_values['file_extension'] = file_extension
    if size is not None:
        update_values['size'] = size
    if duration is not None:
        update_values['duration'] = duration
    if updated_at is not None:
        update_values['updated_at'] = updated_at
    
    if update_values:
        statement = (
            update(Guide).
            where(Guide.id == guide_id).
            values(**update_values).
            execution_options(synchronize_session="fetch")
        )
        db.exec(statement)
        db.commit()
        db.refresh(guide)
    
    return guide