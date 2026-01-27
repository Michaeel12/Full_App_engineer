import logging
import os
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlmodel import Session
from database import get_session
from typing import List, Optional
from auth.dependencies import get_current_user, require_admin
from crud.guide import create_guide, get_guide_by_id, get_all_guides, delete_guide, update_guide, get_guides_by_user_id
from fastapi.responses import FileResponse
from schemas.guide import GuideCreate, GuideRead, GuideUpdate
from models.user import User
from models.guide import Guide
from moviepy.editor import VideoFileClip
import mimetypes

UPLOAD_DIR = "guides"
os.makedirs(UPLOAD_DIR, exist_ok=True)

logger = logging.getLogger(__name__)


def encode_filename_header(filename: str) -> str:
    """
    Enkoduje nazwę pliku dla nagłówka Content-Disposition zgodnie z RFC 5987.
    Obsługuje znaki Unicode (np. polskie znaki diakrytyczne).
    Zwraca string zawierający tylko znaki ASCII-safe.
    """
    # Próbujemy zakodować jako ASCII (fallback dla starszych przeglądarek)
    try:
        ascii_filename = filename.encode('ascii').decode('ascii')
        # Jeśli się uda, używamy prostej formy
        return f'inline; filename="{ascii_filename}"'
    except UnicodeEncodeError:
        # Jeśli są znaki spoza ASCII, używamy RFC 5987
        # Tworzymy bezpieczną nazwę (tylko ASCII) jako fallback - tylko a-z, A-Z, 0-9, -, _, .
        safe_filename = ''.join(c if (c.isascii() and (c.isalnum() or c in ('-', '_', '.'))) else '_' for c in filename)
        # Enkodujemy pełną nazwę w formacie percent-encoding dla filename*
        # quote() przyjmuje string i automatycznie enkoduje UTF-8
        encoded_filename = quote(filename, safe='')
        # Zwracamy nagłówek zgodny z RFC 5987 - ten string jest już ASCII-safe
        return f"inline; filename=\"{safe_filename}\"; filename*=UTF-8''{encoded_filename}"

guide_router = APIRouter()

@guide_router.post("/create", response_model=GuideRead)
async def create_guide_endpoint(
    title: str = Form(...),
    content_type: str = Form(...),
    files: Optional[UploadFile] = File(None),
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    # Sprawdzenie uprawnień
    if not current_user.permissions or not current_user.permissions.can_add_guides:
        logger.warning(f"User {current_user.username} attempted to create guide without permission")
        raise HTTPException(status_code=403, detail="No permission to create guides")
    file_path = None
    file_size = None
    file_extension = None
    video_duration = None

    if files and files.filename:
        # Wyciągnij rozszerzenie
        _, file_extension = os.path.splitext(files.filename)
        
        # Przeczytaj plik
        content = await files.read()
        
        if len(content) > 0:
            # Unikalna nazwa
            from datetime import datetime
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
            unique_filename = f"{timestamp}_{files.filename}"
            file_path = os.path.join(UPLOAD_DIR, unique_filename)
            
            # Zapisz plik
            with open(file_path, "wb") as f_out:
                f_out.write(content)
            
            file_size = os.path.getsize(file_path)
            
            # Jeśli to wideo, wyciągnij duration
            if content_type == "video":
                try:
                    logger.info(f"Extracting duration from video: {file_path}")
                    clip = VideoFileClip(file_path)
                    video_duration = int(clip.duration)
                    clip.close()
                    logger.info(f"Video duration extracted: {video_duration}s")
                except Exception as e:
                    logger.error(f"Error extracting duration: {e}")
            
            logger.info(f"Saved: {unique_filename} ({file_size} bytes, {file_extension})")

    new_guide = create_guide(
        db=db,
        title=title,
        content_type=content_type,
        created_by_id=current_user.id,
        files=file_path,
        file_extension=file_extension,
        size=file_size,
        duration=video_duration
    )
    logger.info(f"Guide created: ID={new_guide.id}, duration={new_guide.duration}s")
    return new_guide

@guide_router.get("/{guide_id}", response_model=GuideRead)
def get_guide_endpoint(
    guide_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    guide = get_guide_by_id(db, guide_id)
    if not guide:
        logger.warning(f"Guide not found with ID: {guide_id}")
        raise HTTPException(status_code=404, detail="Guide not found")
    logger.info(f"Fetched guide with ID: {guide.id}")
    return guide

@guide_router.get("/", response_model=List[GuideRead])
def get_all_guides_endpoint(
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    guides = get_all_guides(db)
    logger.info(f"Fetched all guides, count: {len(guides)}")
    return guides

@guide_router.get("/{guide_id}/file")
def get_guide_file_endpoint(
    guide_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user) 
):
    guide = get_guide_by_id(db, guide_id)
    if not guide:
        logger.warning(f"Guide not found with ID: {guide_id}")
        raise HTTPException(status_code=404, detail="Guide not found")

    file_path = guide.files
    if not file_path or not os.path.exists(file_path):
        logger.warning(f"File not found for guide ID: {guide_id}")
        raise HTTPException(status_code=404, detail="File not found")


    guide.view_count += 1
    db.add(guide)
    db.commit()

    mime_type, _ = mimetypes.guess_type(file_path)
    if mime_type is None:
        ext = guide.file_extension.lower() if guide.file_extension else ''
        mime_types_map = {
            '.pdf': 'application/pdf',
            '.mp4': 'video/mp4',
            '.webm': 'video/webm',
            '.avi': 'video/x-msvideo',
            '.mov': 'video/quicktime',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        }
        mime_type = mime_types_map.get(ext, 'application/octet-stream')

    logger.info(f"Streaming file for guide ID: {guide_id}, MIME: {mime_type}")

    # Przygotuj nazwę pliku z odpowiednim kodowaniem
    full_filename = f"{guide.title}{guide.file_extension}"
    content_disposition = encode_filename_header(full_filename)

    # Nie używamy parametru filename w FileResponse, bo sam tworzy nagłówek Content-Disposition
    # który nie obsługuje znaków Unicode. Zamiast tego ustawiamy ręcznie w headers.
    return FileResponse(
        path=file_path,
        media_type=mime_type,
        headers={
            "Content-Disposition": content_disposition
        }
    )

@guide_router.get("/user/{user_id}", response_model=List[GuideRead])
def get_guides_by_user_endpoint(
    user_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    guides = get_guides_by_user_id(db, user_id)
    logger.info(f"Fetched guides for user ID: {user_id}, count: {len(guides)}")
    return guides

@guide_router.delete("/{guide_id}", response_model=dict)
def delete_guide_endpoint(
    guide_id: int,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    guide = get_guide_by_id(db, guide_id)
    if not guide:
        logger.warning(f"Guide not found for deletion with ID: {guide_id}")
        raise HTTPException(status_code=404, detail="Guide not found")
    
    if not current_user.permissions or not current_user.permissions.can_add_guides:
        if guide.created_by_id != current_user.id:
            logger.warning(f"User {current_user.username} attempted to delete guide without permission: {guide_id}")
            raise HTTPException(status_code=403, detail="No permission to delete guides")
    
    if guide.created_by_id != current_user.id and not current_user.is_admin:
        logger.warning(f"User {current_user.username} attempted to delete a guide they do not own: {guide_id}")
        raise HTTPException(status_code=403, detail="Not authorized to delete this guide")
    success = delete_guide(db, guide_id)
    if success:
        logger.info(f"Guide deleted with ID: {guide_id}")
        return {"detail": "Guide deleted successfully"}
    else:
        logger.error(f"Failed to delete guide with ID: {guide_id}")
        raise HTTPException(status_code=500, detail="Failed to delete guide")

