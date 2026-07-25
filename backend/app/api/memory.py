"""Memory management router."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.security import get_current_user
from app.db.session import get_db
from app.models import User, Project, Message
from app.schemas import MemorySummaryOut
from app.services.memory import compress_memory, count_words

router = APIRouter()


@router.get("/{project_id}", response_model=MemorySummaryOut)
async def get_memory(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    msgs = await db.execute(
        select(Message).where(Message.project_id == project_id)
        .order_by(Message.created_at.asc())
    )
    messages = msgs.scalars().all()

    return MemorySummaryOut(
        warm_memory=project.warm_memory,
        message_count=len(messages),
        word_count=count_words(messages),
    )


@router.post("/{project_id}/compress")
async def trigger_compression(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Manually trigger memory compression for a project."""
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    msgs = await db.execute(
        select(Message).where(Message.project_id == project_id)
        .order_by(Message.created_at.asc())
    )
    messages = msgs.scalars().all()
    summary = await compress_memory(project, list(messages), db)
    await db.commit()
    return {"summary": summary}
