"""
Pydantic v2 schemas — request bodies and response shapes.
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ── Auth ──────────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    email:     EmailStr
    password:  str = Field(min_length=8, max_length=128)
    full_name: Optional[str] = Field(None, max_length=255)


class LoginRequest(BaseModel):
    email:    EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token:  str
    refresh_token: str
    token_type:    str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id:         int
    email:      str
    full_name:  Optional[str]
    avatar_url: Optional[str]
    created_at: datetime


# ── Projects ──────────────────────────────────────────────────────────────────
class ProjectCreate(BaseModel):
    title:      str = Field(min_length=1, max_length=255)
    genre:      str = Field(default="Fantasy", max_length=100)
    tone:       str = Field(default="Serious", max_length=100)
    synopsis:   Optional[str] = None
    directives: Optional[str] = None
    model:      str = Field(default="llama3.2", max_length=100)


class ProjectUpdate(BaseModel):
    title:       Optional[str] = Field(None, max_length=255)
    genre:       Optional[str] = Field(None, max_length=100)
    tone:        Optional[str] = Field(None, max_length=100)
    synopsis:    Optional[str] = None
    directives:  Optional[str] = None
    model:       Optional[str] = Field(None, max_length=100)
    warm_memory: Optional[str] = None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id:          int
    title:       str
    genre:       str
    tone:        str
    synopsis:    Optional[str]
    directives:  Optional[str]
    warm_memory: Optional[str]
    word_count:  int
    model:       str
    is_archived: bool
    created_at:  datetime
    updated_at:  datetime


class ProjectSummary(BaseModel):
    """Lightweight card for dashboard listing."""
    model_config = ConfigDict(from_attributes=True)
    id:         int
    title:      str
    genre:      str
    word_count: int
    updated_at: datetime


# ── Characters ────────────────────────────────────────────────────────────────
class CharacterCreate(BaseModel):
    name:         str = Field(min_length=1, max_length=255)
    role:         str = Field(default="supporting")
    age:          Optional[str] = Field(None, max_length=50)
    appearance:   Optional[str] = None
    personality:  Optional[List[str]] = None
    motivation:   Optional[str] = None
    fear:         Optional[str] = None
    voice_sample: Optional[str] = None
    relationships: Optional[dict] = None


class CharacterUpdate(CharacterCreate):
    name: Optional[str] = Field(None, max_length=255)


class CharacterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id:           int
    project_id:   int
    name:         str
    role:         str
    age:          Optional[str]
    appearance:   Optional[str]
    personality:  Optional[List[str]]
    motivation:   Optional[str]
    fear:         Optional[str]
    voice_sample: Optional[str]
    relationships: Optional[dict]
    created_at:   datetime


# ── Messages ──────────────────────────────────────────────────────────────────
class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id:         int
    role:       str
    content:    str
    word_count: int
    created_at: datetime


# ── Generation ────────────────────────────────────────────────────────────────
class GenerateRequest(BaseModel):
    project_id:  int
    prompt:      str = Field(min_length=1, max_length=4000)
    is_continue: bool = False
    word_limit:  int = Field(default=400, ge=50, le=1500)


class RegenerateRequest(BaseModel):
    project_id: int
    word_limit: int = Field(default=400, ge=50, le=1500)


# ── Memory ────────────────────────────────────────────────────────────────────
class MemorySummaryOut(BaseModel):
    warm_memory: Optional[str]
    message_count: int
    word_count: int


# ── Export ────────────────────────────────────────────────────────────────────
class ExportRequest(BaseModel):
    project_id: int
    format:     str = Field(default="txt")   # txt | pdf
