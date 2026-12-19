from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, Date, Time, DateTime, Text, Float, ForeignKey
from .database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)


class Todo(Base):
    __tablename__ = "todos"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title = Column(String(255), nullable=False)
    priority = Column(String(10), default="medium")  # low / medium / high
    due_date = Column(Date, nullable=True)
    due_time = Column(Time, nullable=True)           # reminder time (needs a due_date)
    is_done = Column(Boolean, default=False)
    # True once the reminder has been sent, so it only fires one time
    reminded = Column(Boolean, nullable=False, default=False, server_default="0")


class Note(Base):
    __tablename__ = "notes"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, default="")
    # "general" for normal notes, "gold" for notes written on the Gold page
    topic = Column(String(30), nullable=False, default="general", server_default="general")
    created_at = Column(DateTime, default=datetime.utcnow)


class GoldPrice(Base):
    """One saved gold price. These rows power the monthly statistics."""
    __tablename__ = "gold_prices"
    id = Column(Integer, primary_key=True, index=True)
    recorded_at = Column(DateTime, default=datetime.utcnow, index=True)  # UTC
    per_gram_24k = Column(Float)
    per_gram_22k = Column(Float)
    per_gram_18k = Column(Float)
    per_ounce = Column(Float)
    change_percent = Column(Float, nullable=True)
