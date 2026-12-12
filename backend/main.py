"""Spanish Tutor FastAPI Backend (Checkpoint 3).

Decoupled Cloud Run API serving Gemini conversational turns, Edge Neural TTS,
and Cloud Firestore Leitner spaced-repetition flashcards.
"""

import asyncio
import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

import yaml
from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from loguru import logger
from pydantic import BaseModel, Field

# Load local .env from backend/ or repo root before initializing services
BACKEND_DIR = Path(__file__).resolve().parent
for env_candidate in (BACKEND_DIR / ".env", BACKEND_DIR.parent / ".env"):
    if env_candidate.exists():
        load_dotenv(env_candidate)
        break

from services.firestore_service import (  # noqa: E402
    get_flashcards,
    save_words_batch,
    update_flashcard_review,
)
from services.gemini_service import generate_chat_turn  # noqa: E402
from services.tts_service import DEFAULT_VOICE, synthesize_speech  # noqa: E402

CONFIG_FILE = BACKEND_DIR / "config.yaml"

VOICE_BY_GENDER = {
    "female": "es-MX-DaliaNeural",
    "male": "es-MX-JorgeNeural",
}


def load_yaml_config() -> Dict[str, Any]:
    if CONFIG_FILE.exists():
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            return yaml.safe_load(f) or {}
    return {}


RAW_CONFIG = load_yaml_config()


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or "deck"


def _build_persona_index() -> Dict[str, Dict[str, Any]]:
    personas_raw = RAW_CONFIG.get("personas", {})
    index: Dict[str, Dict[str, Any]] = {}
    for name, info in personas_raw.items():
        persona_id = _slugify(name)
        gender = str(info.get("gender", "female")).lower()
        voice = VOICE_BY_GENDER.get(gender, DEFAULT_VOICE)
        avatar_rel = info.get("avatar_path", f"assets/{persona_id}.jpg")
        banner_rel = info.get("banner_path", f"assets/{persona_id}-banner.jpg")

        index[persona_id] = {
            "id": persona_id,
            "name": name,
            "gender": gender,
            "voice": voice,
            "region": "MX",
            "desc": info.get("desc", ""),
            "avatar_url": f"/{avatar_rel.lstrip('/')}",
            "banner_url": f"/{banner_rel.lstrip('/')}",
            "system_instruction": info.get(
                "system_instruction",
                f"You are {name}, a warm, supportive Latin American Spanish tutor.",
            ),
        }
    return index


def _build_starter_decks() -> List[Dict[str, Any]]:
    decks_raw = RAW_CONFIG.get("preset_decks", {})
    decks: List[Dict[str, Any]] = []
    for deck_name, cards_map in decks_raw.items():
        cards = []
        for spanish, meta in (cards_map or {}).items():
            cards.append({
                "id": spanish.strip().lower(),
                "spanish": spanish.strip(),
                "english": str((meta or {}).get("english", "")).strip(),
                "box": int((meta or {}).get("box", 1) or 1),
            })
        decks.append({
            "id": _slugify(deck_name),
            "name": deck_name,
            "cards": cards,
        })
    return decks


PERSONAS_BY_ID = _build_persona_index()
STARTER_DECKS = _build_starter_decks()

# -----------------------------------------------------------------------------
# FastAPI Application & CORS
# -----------------------------------------------------------------------------
app = FastAPI(
    title="Spanish Tutor API",
    version="0.3.0",
)

default_origins = "http://localhost:5173,https://spanish-tutor.andrewsandstrom.com"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount persona banner/avatar assets if available
for assets_candidate in (BACKEND_DIR / "assets", BACKEND_DIR.parent / "assets"):
    if assets_candidate.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_candidate)), name="assets")
        break


# -----------------------------------------------------------------------------
# Request / Response Models
# -----------------------------------------------------------------------------
class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1)
    voice: str = Field(default=DEFAULT_VOICE)
    rate: float = Field(default=1.0, ge=0.5, le=2.0)


class FlashcardReviewRequest(BaseModel):
    result: Literal["again", "good"]


# -----------------------------------------------------------------------------
# Endpoints
# -----------------------------------------------------------------------------
@app.get("/api/health")
async def health_check() -> Dict[str, str]:
    return {"status": "ok"}


@app.get("/api/config")
async def get_config() -> Dict[str, Any]:
    public_personas = [
        {k: v for k, v in p.items() if k != "system_instruction"}
        for p in PERSONAS_BY_ID.values()
    ]
    return {
        "personas": public_personas,
        "starter_decks": STARTER_DECKS,
    }


@app.post("/api/chat")
async def chat_turn(
    background_tasks: BackgroundTasks,
    persona_id: str = Form("gabby"),
    history: str = Form("[]"),
    text: Optional[str] = Form(None),
    feedback_rigor: str = Form("Balanced"),
    audio: Optional[UploadFile] = File(None),
) -> Dict[str, Any]:
    persona = PERSONAS_BY_ID.get(persona_id.strip().lower())
    if not persona:
        # Fall back to first configured persona
        persona = next(iter(PERSONAS_BY_ID.values()), None)
    if not persona:
        raise HTTPException(status_code=500, detail="No tutor personas configured.")

    try:
        parsed_history = json.loads(history) if history else []
        if not isinstance(parsed_history, list):
            parsed_history = []
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid history JSON: {exc}")

    audio_bytes: Optional[bytes] = None
    audio_mime_type = "audio/webm"
    if audio is not None:
        audio_bytes = await audio.read()
        if audio.content_type:
            audio_mime_type = audio.content_type

    clean_text = text.strip() if text else None
    if not audio_bytes and not clean_text:
        raise HTTPException(status_code=400, detail="Provide either audio or text input.")

    try:
        result = await asyncio.to_thread(
            generate_chat_turn,
            persona_instruction=persona["system_instruction"],
            history=parsed_history,
            audio_bytes=audio_bytes,
            audio_mime_type=audio_mime_type,
            text_input=clean_text,
            feedback_rigor=feedback_rigor,
        )
    except RuntimeError as exc:
        logger.error(f"Chat turn error: {exc}")
        raise HTTPException(status_code=502, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    saved_words = result.get("saved_words") or []
    if saved_words:
        background_tasks.add_task(save_words_batch, saved_words)

    return result


@app.post("/api/tts")
async def text_to_speech(payload: TTSRequest) -> Response:
    audio_bytes = await synthesize_speech(
        text=payload.text,
        voice=payload.voice,
        rate=payload.rate,
    )
    if not audio_bytes:
        raise HTTPException(status_code=502, detail="Failed to synthesize speech audio.")
    return Response(content=audio_bytes, media_type="audio/mpeg")


@app.get("/api/flashcards")
async def list_flashcards() -> Dict[str, Any]:
    return await asyncio.to_thread(get_flashcards)


@app.patch("/api/flashcards/{word_id}")
async def review_flashcard(word_id: str, payload: FlashcardReviewRequest) -> Dict[str, Any]:
    updated = await asyncio.to_thread(update_flashcard_review, word_id, payload.result)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Flashcard '{word_id}' not found.")
    return updated
