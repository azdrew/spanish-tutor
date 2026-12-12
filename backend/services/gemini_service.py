"""Google GenAI (Gemini) single-pass conversational turn service.

Extracted from tutor.py with zero streamlit dependencies.
"""

import json
import os
import re
from functools import lru_cache
from typing import Any, Dict, List, Optional, Tuple

from google import genai
from google.genai import types
from loguru import logger

FALLBACK_MODELS: List[str] = [
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
]

SAVE_TAG_PATTERN = re.compile(r"\[SAVE:\s*([^\]|]+)(?:\|([^\]]+))?\]")


@lru_cache(maxsize=1)
def get_gemini_client() -> Optional[genai.Client]:
    """Initialize cached Google GenAI Gemini client."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        logger.warning("GEMINI_API_KEY is not set.")
        return None
    try:
        return genai.Client(api_key=api_key)
    except Exception as exc:
        logger.error(f"Gemini client initialization error: {exc}")
        return None


def parse_vocabulary_tags(text: str) -> Tuple[str, List[Dict[str, str]]]:
    """Extract [SAVE: spanish | english] tags and return (clean_reply, saved_words)."""
    matches = SAVE_TAG_PATTERN.findall(text)
    saved_words: List[Dict[str, str]] = []
    seen_ids = set()

    for spanish, english in matches:
        sp = spanish.strip()
        en = english.strip() if english else ""
        if not sp:
            continue
        word_id = sp.lower()
        if word_id in seen_ids:
            continue
        seen_ids.add(word_id)
        saved_words.append({
            "id": word_id,
            "spanish": sp,
            "english": en,
        })

    cleaned_text = SAVE_TAG_PATTERN.sub("", text).strip()
    return cleaned_text, saved_words


def extract_turn_json(raw_text: str) -> Dict[str, str]:
    """Extract structured JSON containing transcription, reply, and translation."""
    clean = raw_text.strip()
    match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", clean, re.DOTALL)
    if match:
        clean = match.group(1).strip()
    else:
        brace_match = re.search(r"(\{.*\})", clean, re.DOTALL)
        if brace_match:
            clean = brace_match.group(1).strip()

    try:
        data = json.loads(clean)
        if isinstance(data, dict):
            return {
                "transcription": str(data.get("transcription", "") or ""),
                "reply": str(data.get("reply", "") or ""),
                "translation": str(data.get("translation", "") or ""),
            }
    except Exception as exc:
        logger.warning(f"JSON loads failed: {exc}. Attempting regex field extraction...")

        def _extract_field(field: str, fallback: str = "") -> str:
            m = re.search(rf'"{field}"\s*:\s*"((?:[^"\\]|\\.)*)"', clean)
            if not m:
                return fallback
            try:
                return m.group(1).encode().decode("unicode_escape")
            except Exception:
                return m.group(1)

        return {
            "transcription": _extract_field("transcription", ""),
            "reply": _extract_field("reply", raw_text),
            "translation": _extract_field("translation", ""),
        }

    return {"transcription": "", "reply": raw_text, "translation": ""}


def generate_chat_turn(
    persona_instruction: str,
    history: List[Dict[str, Any]],
    audio_bytes: Optional[bytes] = None,
    audio_mime_type: str = "audio/webm",
    text_input: Optional[str] = None,
    feedback_rigor: str = "Balanced",
) -> Dict[str, Any]:
    """Run single-pass Gemini structured JSON generation for a voice or text turn."""
    client = get_gemini_client()
    if not client:
        raise RuntimeError("GEMINI_API_KEY is not configured on the server.")

    system_instruction = f"""
{persona_instruction}

FEEDBACK RIGOR: {feedback_rigor}
- Speak primarily in Latin American Spanish tailored for an advanced beginner (A2).
- Keep replies engaging, encouraging, and under 3-4 sentences.
- End your turn with a natural conversational question to continue the flow.
- If the user struggles with vocabulary or uses mixed English/Spanish ('Spanglish'), gently provide the right term and append a hidden tag: [SAVE: spanish_word | english_translation] inside your reply to save it to their flashcard deck.

CRITICAL STRUCTURED OUTPUT REQUIREMENT:
You must respond with a valid JSON object containing exactly three string fields:
{{
  "transcription": "Full, complete, verbatim transcription of EVERYTHING the student said from start to finish in Spanish or English. Never omit, truncate, cut off, or summarize what the student said. If the user provided text input, repeat the user text exactly.",
  "reply": "Your Spanish response to the user following persona and feedback rules, including any [SAVE: word | translation] tag.",
  "translation": "Clear, natural English translation of your Spanish reply (excluding any [SAVE: ...] tags)."
}}
"""

    contents: List[types.Content] = []
    for hist_msg in history[-6:]:
        role = hist_msg.get("role", "user")
        role_tag = "user" if role == "user" else "model"
        msg_text = hist_msg.get("text") or hist_msg.get("content") or ""
        if msg_text:
            contents.append(
                types.Content(
                    role=role_tag,
                    parts=[types.Part.from_text(text=msg_text)],
                )
            )

    if audio_bytes:
        # Normalize mime type (strip codec parameters like audio/webm;codecs=opus)
        normalized_mime = (audio_mime_type or "audio/webm").split(";")[0].strip()
        latest_part = types.Part.from_bytes(data=audio_bytes, mime_type=normalized_mime)
    elif text_input:
        latest_part = types.Part.from_text(text=text_input)
    else:
        raise ValueError("Either audio or text must be provided.")

    contents.append(types.Content(role="user", parts=[latest_part]))

    raw_response_text: Optional[str] = None
    last_err: Optional[Exception] = None

    for model_cand in FALLBACK_MODELS:
        try:
            resp = client.models.generate_content(
                model=model_cand,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    max_output_tokens=2048,
                    temperature=0.7,
                    http_options=types.HttpOptions(timeout=15000),
                ),
            )
            if resp.text:
                raw_response_text = resp.text
                break
        except Exception as exc:
            last_err = exc
            logger.warning(f"Model {model_cand} generation error: {exc}. Trying fallback...")

    if not raw_response_text:
        raise RuntimeError(f"All Gemini models failed: {last_err}")

    turn_data = extract_turn_json(raw_response_text)
    raw_reply = turn_data.get("reply", "").strip() or raw_response_text
    clean_reply, saved_words = parse_vocabulary_tags(raw_reply)
    clean_translation = SAVE_TAG_PATTERN.sub("", turn_data.get("translation", "")).strip()

    transcript = turn_data.get("transcription", "").strip()
    if not transcript:
        transcript = text_input.strip() if text_input else "[Recorded audio]"

    return {
        "transcript": transcript,
        "reply": clean_reply,
        "translation": clean_translation,
        "saved_words": saved_words,
    }
