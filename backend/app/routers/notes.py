from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_user
from ..models import Note, User
from ..schemas import NoteIn, NoteOut

router = APIRouter(prefix="/notes", tags=["notes"])


def _get_own(db: Session, note_id: int, user: User) -> Note:
    note = db.query(Note).filter(Note.id == note_id, Note.user_id == user.id).first()
    if not note:
        raise HTTPException(404, "Note not found")
    return note


@router.get("", response_model=List[NoteOut])
def list_notes(
    q: Optional[str] = None,
    topic: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Note).filter(Note.user_id == user.id)
    if topic:
        query = query.filter(Note.topic == topic)
    if q:
        like = f"%{q}%"
        query = query.filter(Note.title.like(like) | Note.content.like(like))
    return query.order_by(Note.id.desc()).all()


@router.post("", response_model=NoteOut, status_code=201)
def create_note(data: NoteIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    note = Note(**data.model_dump(), user_id=user.id)
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.put("/{note_id}", response_model=NoteOut)
def update_note(note_id: int, data: NoteIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    note = _get_own(db, note_id, user)
    # The topic is fixed when the note is created, so editing never moves a note
    note.title, note.content = data.title, data.content
    db.commit()
    db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=204)
def delete_note(note_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_get_own(db, note_id, user))
    db.commit()
