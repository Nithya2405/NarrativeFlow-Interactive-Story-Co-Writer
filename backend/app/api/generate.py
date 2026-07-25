"""
Generation router — Server-Sent Events streaming endpoint.
POST /api/generate/stream  → SSE stream of story tokens
POST /api/generate/pitch   → one-shot story pitch JSON
GET  /api/generate/models  → list available Ollama models
"""
import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.security import get_current_user
from app.db.session import get_db
from app.models import User, Project, Character, Message
from app.schemas import GenerateRequest, RegenerateRequest
from app.services.ollama import (
    stream_generate, call_once, build_system_prompt,
    get_ollama_models, check_ollama,
)
from app.services.memory import (
    compress_memory, get_hot_messages, count_words, needs_compression
)
from app.services.validation import validate_prompt

router = APIRouter()

_PITCH_SYSTEM = """\
You are a creative story pitch generator. Return ONLY a valid JSON object with these keys:
  title, setting, protagonist, conflict, twist, opening_line
Rules:
- title: poetic and memorable, 3-6 words
- setting: 1-2 sentences establishing world and time
- protagonist: name + one compelling trait + one specific flaw
- conflict: irresolvable through ordinary means
- twist: recontextualises the entire premise
- opening_line: first sentence of the novel — must compel the reader forward
Return ONLY the JSON. No preamble, no markdown fences.\
"""


@router.get("/health")
async def generation_health():
    ok = await check_ollama()
    models = await get_ollama_models() if ok else []
    return {"ollama_online": ok, "models": models}


@router.get("/models")
async def list_models(current_user: User = Depends(get_current_user)):
    return {"models": await get_ollama_models()}


@router.post("/stream")
async def stream_story(
    body: GenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    SSE endpoint that streams story generation token by token.
    Response format: text/event-stream
    Each event: data: <token>\n\n
    Final event: data: [DONE]\n\n
    """
    # ── Load project (user-scoped) ────────────────────────────────────────────
    result = await db.execute(
        select(Project).where(Project.id == body.project_id, Project.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # ── Load characters ───────────────────────────────────────────────────────
    chars_result = await db.execute(
        select(Character).where(Character.project_id == project.id)
    )
    characters = chars_result.scalars().all()

    # ── Load messages ─────────────────────────────────────────────────────────
    msgs_result = await db.execute(
        select(Message)
        .where(Message.project_id == project.id)
        .order_by(Message.created_at.asc())
    )
    all_messages = msgs_result.scalars().all()

    # ── Validate prompt ───────────────────────────────────────────────────────
    user_content = (
        "Continue the story naturally from exactly where we left off."
        if body.is_continue
        else body.prompt
    )
    is_valid, rejection = await validate_prompt(user_content, project.model, body.is_continue)

    if not is_valid:
        # Store rejection as assistant message and stream it back
        reject_msg = Message(project_id=project.id, role="assistant", content=rejection, word_count=0)
        db.add(reject_msg)
        await db.commit()
        async def rejection_stream():
            yield f"data: {rejection}\n\n"
            yield "data: [DONE]\n\n"
        return StreamingResponse(rejection_stream(), media_type="text/event-stream")

    # ── Store user message ────────────────────────────────────────────────────
    user_msg = Message(
        project_id=project.id,
        role="user",
        content=user_content,
        word_count=len(user_content.split()),
    )
    db.add(user_msg)
    await db.flush()

    # ── Build prompt ──────────────────────────────────────────────────────────
    hot_messages = get_hot_messages(list(all_messages) + [user_msg])
    system_prompt = build_system_prompt(project, list(characters), hot_messages, body.word_limit)
    ollama_messages = [{"role": m.role, "content": m.content} for m in hot_messages]

    # ── Stream and accumulate ─────────────────────────────────────────────────
    async def event_generator():
        full_response = []
        try:
            async for chunk in stream_generate(ollama_messages, project.model, system_prompt):
                full_response.append(chunk)
                # SSE format: data: <chunk>\n\n
                data = json.dumps({"token": chunk})
                yield f"data: {data}\n\n"
        finally:
            # ── Persist AI response ───────────────────────────────────────────
            full_text = "".join(full_response)
            if full_text:
                ai_msg = Message(
                    project_id=project.id,
                    role="assistant",
                    content=full_text,
                    word_count=len(full_text.split()),
                )
                db.add(ai_msg)

                # Update project word count
                all_ai_messages = [m for m in all_messages if m.role == "assistant"]
                project.word_count = count_words(all_ai_messages) + len(full_text.split())

                # Memory compression check
                total_count = len(all_messages) + 2  # +user+ai
                if needs_compression(total_count):
                    new_all = list(all_messages) + [user_msg, ai_msg]
                    await compress_memory(project, new_all, db)

                await db.commit()

            yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@router.post("/pitch")
async def generate_pitch(
    project_id: int,
    genre: str = "Fantasy",
    tone: str = "Serious",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a structured story pitch via Ollama."""
    # Verify project ownership
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    prompt = f"Genre: {genre} | Tone: {tone}\nGenerate the story pitch now."
    raw = await call_once(prompt, model=project.model, system=_PITCH_SYSTEM)

    # Extract JSON from response
    start = raw.find("{")
    end   = raw.rfind("}") + 1
    if start == -1 or end == 0:
        raise HTTPException(status_code=502, detail="Could not parse pitch from model response")

    try:
        pitch = json.loads(raw[start:end])
        return {"pitch": pitch}
    except json.JSONDecodeError:
        raise HTTPException(status_code=502, detail="Invalid JSON from model response")


@router.post("/regenerate")
async def regenerate_last(
    body: RegenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Delete the last assistant message and return the last user message
    so the client can re-trigger generation.
    """
    result = await db.execute(
        select(Project).where(Project.id == body.project_id, Project.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Get last two messages
    msgs_result = await db.execute(
        select(Message)
        .where(Message.project_id == project.id)
        .order_by(Message.created_at.desc())
        .limit(2)
    )
    last_msgs = msgs_result.scalars().all()

    # Delete the last assistant message if it exists
    for m in last_msgs:
        if m.role == "assistant":
            await db.delete(m)
            break

    await db.commit()

    # Return the last user message so the client knows what to regenerate from
    last_user = next((m for m in last_msgs if m.role == "user"), None)
    return {
        "last_user_prompt": last_user.content if last_user else None,
        "word_limit": body.word_limit,
    }
