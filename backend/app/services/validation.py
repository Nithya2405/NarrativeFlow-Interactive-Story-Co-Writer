"""
3-layer scope validation pipeline.
L1: Regex pattern guard     (instant)
L2: Heuristic keyword score (< 1ms)
L3: LLM mini-classifier     (async, only for ambiguous prompts)
"""
import re
from typing import Tuple

from app.services.ollama import call_once

# ── Layer 1: Hard reject patterns ────────────────────────────────────────────
_L1_PATTERNS = [
    r"```[\s\S]*```",
    r"\b(def |function |class |import |SELECT |FROM |CREATE TABLE)\b",
    r"\d+\s*[+\-*/]\s*\d+",
    r"https?://",
    r"\b(recipe|weather|stock price|news today|translate this|convert \d|fix my code|debug|essay about)\b",
    r"\b(what is the capital|how do i|explain to me|give me advice)\b",
]

def _pattern_guard(prompt: str) -> bool:
    """Returns True if prompt passes (is likely story)."""
    for pat in _L1_PATTERNS:
        if re.search(pat, prompt, re.IGNORECASE):
            return False
    return True


# ── Layer 2: Keyword heuristic ────────────────────────────────────────────────
_STORY_SIGNALS = [
    "character","scene","chapter","story","narrative","plot","describe","write",
    "continue","setting","protagonist","villain","forest","castle","spaceship",
    "said","whispered","walked","looked","felt","darkness","discovered","followed",
    "began","escaped","the door","the room","the night","his","her","they","it was",
]
_OFFTOPIC_SIGNALS = [
    "how do","what is","explain","can you tell","calculate","solve","what are the",
    "list the","give me","recommend a","best phone","fix","debug","homework",
    "summarize this article","real world","actual fact",
]

def _heuristic_score(prompt: str) -> float:
    lower = prompt.lower()
    story  = sum(1 for s in _STORY_SIGNALS   if s in lower)
    offtop = sum(1 for s in _OFFTOPIC_SIGNALS if s in lower)
    denom  = max(story + offtop, 1)
    return story / denom


# ── Layer 3: LLM mini-classifier ──────────────────────────────────────────────
_CLASSIFIER_SYSTEM = (
    "You are a strict classifier. Respond with exactly one word: STORY or OFF_TOPIC.\n"
    "STORY = writing, continuing, or developing fictional narrative.\n"
    "OFF_TOPIC = anything else: facts, code, math, advice, general chat."
)

async def _llm_classify(prompt: str, model: str) -> bool:
    """Returns True if story-related. Fails open on error."""
    try:
        result = await call_once(
            f'Classify this request: "{prompt[:300]}"',
            model=model,
            system=_CLASSIFIER_SYSTEM,
        )
        return "OFF_TOPIC" not in result.upper()
    except Exception:
        return True  # fail open


# ── Public API ────────────────────────────────────────────────────────────────
REDIRECT_MESSAGE = (
    "✒️ *My purpose is our story.* I can't help with that here — "
    "but I'm ready whenever you want to continue writing. "
    "What happens next in the narrative?"
)

async def validate_prompt(prompt: str, model: str, is_continue: bool = False) -> Tuple[bool, str]:
    """
    Returns (is_valid, rejection_message_or_empty).
    Continue/Regenerate requests always bypass validation.
    """
    if is_continue:
        return True, ""

    # L1
    if not _pattern_guard(prompt):
        return False, REDIRECT_MESSAGE

    # L2
    score = _heuristic_score(prompt)
    if score < 0.20:
        return False, REDIRECT_MESSAGE

    # L3 — only for ambiguous zone
    if 0.20 <= score < 0.65:
        if not await _llm_classify(prompt, model):
            return False, REDIRECT_MESSAGE

    return True, ""
