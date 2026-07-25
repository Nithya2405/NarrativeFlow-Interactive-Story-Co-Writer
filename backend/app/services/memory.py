"""
Story memory compression service.
Hot memory  → last N messages verbatim
Warm memory → compressed summary (in project.warm_memory)
Cold memory → all messages in DB (never deleted unless user requests)
"""
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.core.config import settings
from app.models import Message, Project
from app.services.ollama import call_once

_SUMMARISER_SYSTEM = """\
You are a story continuity assistant. Summarise the story so far for narrative continuity.
Include: key plot events in order, current scene and situation, unresolved tensions, \
character states (emotional, physical, relational).
Write in present tense. Maximum 350 words. Preserve all proper nouns exactly.
Return ONLY the summary — no preamble, no labels.\
"""


def needs_compression(message_count: int) -> bool:
    return message_count > settings.COMPRESS_AT_MESSAGES


async def compress_memory(
    project: Project,
    messages: List[Message],
    db: AsyncSession,
) -> str:
    """
    Summarise oldest messages into warm memory.
    Returns the new summary string.
    """
    hot_count  = settings.HOT_MEMORY_WINDOW
    old_msgs   = messages[:-hot_count] if len(messages) > hot_count else []

    if not old_msgs:
        return project.warm_memory or ""

    # Build text to summarise
    parts = []
    if project.warm_memory:
        parts.append(f"[Previous Summary]\n{project.warm_memory}")
    parts.append("[New Story Turns]")
    for m in old_msgs:
        role = "Writer" if m.role == "user" else "NarrativeFlow"
        parts.append(f"{role}: {m.content[:600]}")

    summary_input = "\n\n".join(parts)

    new_summary = await call_once(
        summary_input,
        model=project.model,
        system=_SUMMARISER_SYSTEM,
    )

    # Update project warm memory
    project.warm_memory = new_summary
    return new_summary


def get_hot_messages(messages: List[Message]) -> List[Message]:
    """Return only the hot-window messages for prompt assembly."""
    return messages[-settings.HOT_MEMORY_WINDOW:]


def count_words(messages: List[Message]) -> int:
    return sum(
        len(m.content.split())
        for m in messages
        if m.role == "assistant"
    )
