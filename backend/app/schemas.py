from datetime import date, datetime, time
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    name: str


class TodoIn(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    priority: str = "medium"
    due_date: Optional[date] = None
    due_time: Optional[time] = None
    is_done: bool = False


class TodoOut(TodoIn):
    id: int
    reminded: bool = False
    model_config = {"from_attributes": True}


class NoteIn(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    content: str = ""
    topic: str = Field(default="general", max_length=30)


class NoteOut(NoteIn):
    id: int
    created_at: datetime
    model_config = {"from_attributes": True}
