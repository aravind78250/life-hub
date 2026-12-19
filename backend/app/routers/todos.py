from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Todo, User
from ..schemas import TodoIn, TodoOut

router = APIRouter(prefix="/todos", tags=["todos"])


def _get_own(db: Session, todo_id: int, user: User) -> Todo:
    # Filtering by user_id means users can never touch each other's data
    todo = db.query(Todo).filter(Todo.id == todo_id, Todo.user_id == user.id).first()
    if not todo:
        raise HTTPException(404, "Todo not found")
    return todo


@router.get("", response_model=List[TodoOut])
def list_todos(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Todo).filter(Todo.user_id == user.id).order_by(Todo.is_done, Todo.id.desc()).all()


@router.get("/due-now", response_model=List[TodoOut])
def due_now(now: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """
    Returns tasks whose reminder time has arrived and marks them as reminded,
    so each reminder is delivered exactly once.
    The browser sends its own local time (for example 2026-12-17T14:30),
    so reminders are correct in any time zone.
    """
    try:
        now_dt = datetime.strptime(now, "%Y-%m-%dT%H:%M")
    except ValueError:
        raise HTTPException(400, "now must look like 2026-12-17T14:30")

    candidates = (
        db.query(Todo)
        .filter(
            Todo.user_id == user.id,
            Todo.is_done == False,  # noqa: E712
            Todo.reminded == False,  # noqa: E712
            Todo.due_date.isnot(None),
            Todo.due_time.isnot(None),
        )
        .all()
    )
    due = [t for t in candidates if datetime.combine(t.due_date, t.due_time) <= now_dt]
    for t in due:
        t.reminded = True
    db.commit()
    return due


@router.post("", response_model=TodoOut, status_code=201)
def create_todo(data: TodoIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    values = data.model_dump()
    if values["due_date"] is None:
        values["due_time"] = None  # a time without a date makes no sense
    todo = Todo(**values, user_id=user.id)
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


@router.put("/{todo_id}", response_model=TodoOut)
def update_todo(todo_id: int, data: TodoIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    todo = _get_own(db, todo_id, user)
    values = data.model_dump()
    if values["due_date"] is None:
        values["due_time"] = None

    schedule_changed = todo.due_date != values["due_date"] or todo.due_time != values["due_time"]
    reopened = todo.is_done and not values["is_done"]

    for key, value in values.items():
        setattr(todo, key, value)
    if schedule_changed or reopened:
        todo.reminded = False  # new time (or task reopened): remind again

    db.commit()
    db.refresh(todo)
    return todo


@router.delete("/{todo_id}", status_code=204)
def delete_todo(todo_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(_get_own(db, todo_id, user))
    db.commit()
