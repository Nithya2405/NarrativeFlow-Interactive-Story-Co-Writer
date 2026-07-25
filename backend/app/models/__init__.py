"""
SQLAlchemy ORM models — all tables in one file for clarity.
Split into separate files as the app grows.
"""
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import (
    String, Integer, Text, Boolean, DateTime, ForeignKey,
    JSON, Index, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def utcnow():
    return datetime.now(timezone.utc)


# ── Users ─────────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id:            Mapped[int]  = mapped_column(Integer, primary_key=True, index=True)
    email:         Mapped[str]  = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str]  = mapped_column(String(255), nullable=False)
    full_name:     Mapped[Optional[str]] = mapped_column(String(255))
    avatar_url:    Mapped[Optional[str]] = mapped_column(String(512))
    is_active:     Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified:   Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at:    Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at:    Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    projects:  Mapped[List["Project"]]  = relationship("Project",  back_populates="user", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<User {self.email}>"


# ── Projects ──────────────────────────────────────────────────────────────────
class Project(Base):
    __tablename__ = "projects"

    id:          Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id:     Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title:       Mapped[str] = mapped_column(String(255), nullable=False)
    genre:       Mapped[str] = mapped_column(String(100), default="Fantasy", nullable=False)
    tone:        Mapped[str] = mapped_column(String(100), default="Serious", nullable=False)
    synopsis:    Mapped[Optional[str]] = mapped_column(Text)
    directives:  Mapped[Optional[str]] = mapped_column(Text)  # Writer instructions
    warm_memory: Mapped[Optional[str]] = mapped_column(Text)  # Compressed story summary
    word_count:  Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    model:       Mapped[str] = mapped_column(String(100), default="llama3.2", nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at:  Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at:  Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user:       Mapped["User"]           = relationship("User", back_populates="projects")
    characters: Mapped[List["Character"]] = relationship("Character", back_populates="project", cascade="all, delete-orphan")
    messages:   Mapped[List["Message"]]   = relationship("Message",   back_populates="project", cascade="all, delete-orphan", order_by="Message.created_at")

    __table_args__ = (
        Index("ix_projects_user_updated", "user_id", "updated_at"),
    )


# ── Characters ────────────────────────────────────────────────────────────────
class Character(Base):
    __tablename__ = "characters"

    id:           Mapped[int]           = mapped_column(Integer, primary_key=True, index=True)
    project_id:   Mapped[int]           = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name:         Mapped[str]           = mapped_column(String(255), nullable=False)
    role:         Mapped[str]           = mapped_column(String(100), default="supporting")  # protagonist | antagonist | supporting | minor
    age:          Mapped[Optional[str]] = mapped_column(String(50))
    appearance:   Mapped[Optional[str]] = mapped_column(Text)
    personality:  Mapped[Optional[list]] = mapped_column(JSON)  # list of trait strings
    motivation:   Mapped[Optional[str]] = mapped_column(Text)
    fear:         Mapped[Optional[str]] = mapped_column(Text)
    voice_sample: Mapped[Optional[str]] = mapped_column(Text)
    relationships: Mapped[Optional[dict]] = mapped_column(JSON)  # {char_name: relationship_desc}
    created_at:   Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at:   Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    project: Mapped["Project"] = relationship("Project", back_populates="characters")


# ── Messages ──────────────────────────────────────────────────────────────────
class Message(Base):
    __tablename__ = "messages"

    id:         Mapped[int]  = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int]  = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    role:       Mapped[str]  = mapped_column(String(20), nullable=False)   # user | assistant | system
    content:    Mapped[str]  = mapped_column(Text, nullable=False)
    word_count: Mapped[int]  = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    project: Mapped["Project"] = relationship("Project", back_populates="messages")

    __table_args__ = (
        Index("ix_messages_project_created", "project_id", "created_at"),
    )


# Re-export for alembic autogenerate
__all__ = ["User", "Project", "Character", "Message", "Base"]
