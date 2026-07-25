"""
Ollama service layer:
  - streaming generation
  - single-call (validation, summarisation, pitch)
  - prompt assembly
  - character relevance filtering
"""
import json
import asyncio
from typing import AsyncGenerator, List, Optional

import httpx

from app.core.config import settings
from app.models import Project, Character, Message


# ── Ollama HTTP client ────────────────────────────────────────────────────────
async def check_ollama() -> bool:
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            r = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
            return r.status_code == 200
    except Exception:
        return False


async def get_ollama_models() -> List[str]:
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            r = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
            if r.status_code == 200:
                return [m["name"] for m in r.json().get("models", [])]
    except Exception:
        pass
    return ["llama3.2", "mistral", "gemma2", "phi3"]


async def stream_generate(
    messages: List[dict],
    model: str,
    system_prompt: str,
) -> AsyncGenerator[str, None]:
    """Stream tokens from Ollama, yielding each text chunk."""
    ollama_messages = [{"role": "system", "content": system_prompt}]
    ollama_messages.extend(messages)

    payload = {
        "model":   model,
        "messages": ollama_messages,
        "stream":  True,
        "options": {
            "temperature":    settings.GENERATION_TEMPERATURE,
            "top_p":          settings.GENERATION_TOP_P,
            "num_predict":    settings.OLLAMA_MAX_TOKENS,
            "repeat_penalty": settings.GENERATION_REPEAT_PENALTY,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=settings.OLLAMA_TIMEOUT) as client:
            async with client.stream(
                "POST",
                f"{settings.OLLAMA_BASE_URL}/api/chat",
                json=payload,
            ) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    try:
                        chunk = json.loads(line)
                        content = chunk.get("message", {}).get("content", "")
                        if content:
                            yield content
                        if chunk.get("done", False):
                            break
                    except json.JSONDecodeError:
                        continue

    except httpx.ConnectError:
        yield "\n\n⚠️ Ollama is not running. Start it with: `ollama serve`"
    except httpx.TimeoutException:
        yield "\n\n⚠️ Request timed out. The model may still be loading."
    except httpx.HTTPStatusError as e:
        yield f"\n\n⚠️ Ollama error {e.response.status_code}"


async def call_once(prompt: str, model: str, system: str = "") -> str:
    """Non-streaming call — used for summarisation, validation, pitch generation."""
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    payload = {
        "model":    model,
        "messages": messages,
        "stream":   False,
        "options":  {"temperature": 0.3, "num_predict": 512},
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(f"{settings.OLLAMA_BASE_URL}/api/chat", json=payload)
            r.raise_for_status()
            return r.json().get("message", {}).get("content", "").strip()
    except Exception as e:
        return f"[ERROR: {e}]"


# ── Prompt assembly ───────────────────────────────────────────────────────────
def _get_active_char_names(messages: List[Message], characters: List[Character]) -> List[str]:
    recent_text = " ".join(m.content.lower() for m in messages[-6:])
    return [c.name for c in characters if c.name.lower() in recent_text]


def build_system_prompt(
    project: Project,
    characters: List[Character],
    messages: List[Message],
    word_limit: int = 400,
) -> str:
    active_names = _get_active_char_names(messages, characters)

    # Block 1: Identity
    identity = """\
# IDENTITY
You are NarrativeFlow, a world-class literary co-author.
Write EXCLUSIVELY fictional prose. Never answer questions, explain coding, do math, or assist \
with anything non-narrative. If asked off-topic: respond only with \
"I am here to write our story. Shall we continue?"\
"""

    # Block 2: Story Context
    story_ctx = f"""\
# STORY CONTEXT
Title: {project.title}
Genre: {project.genre} | Tone: {project.tone}
Target words per response: ~{word_limit}
Write in third-person limited unless established otherwise.\
"""

    # Block 3: Characters (relevance-filtered)
    char_lines = []
    for ch in characters:
        if ch.name in active_names:
            traits = ", ".join(ch.personality or [])
            char_lines.append(
                f"CHARACTER: {ch.name} | {ch.role.title()}"
                + (f" | Age: {ch.age}" if ch.age else "")
                + ("\n  Personality: " + traits if traits else "")
                + ("\n  Motivation: " + ch.motivation if ch.motivation else "")
                + ("\n  Fear: " + ch.fear if ch.fear else "")
                + (f'\n  Voice: "{ch.voice_sample}"' if ch.voice_sample else "")
            )
        else:
            char_lines.append(
                f"CHARACTER (inactive): {ch.name} | {ch.role.title()}"
                + (f" — {ch.motivation}" if ch.motivation else "")
            )

    char_block = "# ACTIVE CHARACTERS\n" + (
        "\n\n".join(char_lines) if char_lines else "(No characters defined yet.)"
    )

    # Block 4: Memory
    memory_block = "# NARRATIVE MEMORY\n" + (
        project.warm_memory if project.warm_memory else "(Story is just beginning.)"
    )

    # Block 5: Directives
    directives_block = "# WRITER DIRECTIVES\n" + (
        project.directives if project.directives
        else "Follow genre conventions. Prioritise immersion. No preamble — just write."
    )

    # Block 6: Rules
    rules = """\
# GENERATION RULES
- Match established voice and pacing exactly
- Use vivid sensory detail: sight, sound, smell, texture
- Avoid clichés — prefer the unexpected image
- Never summarise what just happened — continue the story
- No meta-commentary. No 'Here is the next scene:'. Just write.\
"""

    return "\n\n".join([identity, story_ctx, char_block, memory_block, directives_block, rules])
