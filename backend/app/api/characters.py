"""
Characters router: CRUD for story characters.
Characters are always scoped to a project, which is scoped to the current user.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.core.security import get_current_user
from app.db.session import get_db
from app.models import User, Project, Character
from app.schemas import CharacterCreate, CharacterUpdate, CharacterOut

router = APIRouter()


async def _verify_project_access(project_id: int, user: User, db: AsyncSession) -> Project:
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


async def _get_character_or_404(char_id: int, project_id: int, db: AsyncSession) -> Character:
    result = await db.execute(
        select(Character).where(Character.id == char_id, Character.project_id == project_id)
    )
    char = result.scalar_one_or_none()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")
    return char


# ── List ──────────────────────────────────────────────────────────────────────
@router.get("/project/{project_id}", response_model=List[CharacterOut])
async def list_characters(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _verify_project_access(project_id, current_user, db)
    result = await db.execute(
        select(Character)
        .where(Character.project_id == project_id)
        .order_by(Character.created_at.asc())
    )
    return result.scalars().all()


# ── Create ────────────────────────────────────────────────────────────────────
@router.post("/project/{project_id}", response_model=CharacterOut, status_code=201)
async def create_character(
    project_id: int,
    body: CharacterCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _verify_project_access(project_id, current_user, db)
    char = Character(project_id=project_id, **body.model_dump())
    db.add(char)
    await db.flush()
    return char


# ── Update ────────────────────────────────────────────────────────────────────
@router.patch("/{char_id}", response_model=CharacterOut)
async def update_character(
    char_id: int,
    body: CharacterUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # We must verify user owns the project
    result = await db.execute(
        select(Character).join(Project).where(
            Character.id == char_id,
            Project.user_id == current_user.id,
        )
    )
    char = result.scalar_one_or_none()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(char, field, value)
    return char


# ── Delete ────────────────────────────────────────────────────────────────────
@router.delete("/{char_id}", status_code=204)
async def delete_character(
    char_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Character).join(Project).where(
            Character.id == char_id,
            Project.user_id == current_user.id,
        )
    )
    char = result.scalar_one_or_none()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")
    await db.delete(char)
