"""
Projects router: CRUD for story projects.
All endpoints are user-scoped — users can only access their own projects.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List

from app.core.security import get_current_user
from app.db.session import get_db
from app.models import User, Project, Message
from app.schemas import ProjectCreate, ProjectUpdate, ProjectOut, ProjectSummary, MessageOut

router = APIRouter()


async def _get_project_or_404(project_id: int, user: User, db: AsyncSession) -> Project:
    """Fetch a project that belongs to the current user."""
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# ── List ──────────────────────────────────────────────────────────────────────
@router.get("/", response_model=List[ProjectSummary])
async def list_projects(
    archived: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project)
        .where(Project.user_id == current_user.id, Project.is_archived == archived)
        .order_by(Project.updated_at.desc())
    )
    return result.scalars().all()


# ── Create ────────────────────────────────────────────────────────────────────
@router.post("/", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(
    body: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = Project(user_id=current_user.id, **body.model_dump())
    db.add(project)
    await db.flush()
    return project


# ── Get one ───────────────────────────────────────────────────────────────────
@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await _get_project_or_404(project_id, current_user, db)


# ── Update ────────────────────────────────────────────────────────────────────
@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: int,
    body: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = await _get_project_or_404(project_id, current_user, db)
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(project, field, value)
    return project


# ── Delete / Archive ──────────────────────────────────────────────────────────
@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = await _get_project_or_404(project_id, current_user, db)
    await db.delete(project)


@router.post("/{project_id}/archive", response_model=ProjectOut)
async def archive_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = await _get_project_or_404(project_id, current_user, db)
    project.is_archived = True
    return project


# ── Messages ──────────────────────────────────────────────────────────────────
@router.get("/{project_id}/messages", response_model=List[MessageOut])
async def get_messages(
    project_id: int,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_project_or_404(project_id, current_user, db)
    result = await db.execute(
        select(Message)
        .where(Message.project_id == project_id)
        .order_by(Message.created_at.asc())
        .limit(limit)
        .offset(offset)
    )
    return result.scalars().all()


@router.delete("/{project_id}/messages", status_code=status.HTTP_204_NO_CONTENT)
async def clear_messages(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Clear conversation history (keeps project + characters)."""
    project = await _get_project_or_404(project_id, current_user, db)
    await db.execute(
        Message.__table__.delete().where(Message.project_id == project_id)
    )
    project.word_count = 0
    project.warm_memory = None
