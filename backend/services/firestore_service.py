"""Cloud Firestore service for vocabulary persistence and Leitner SRS scheduling.

Extracted from tutor.py with zero streamlit or firebase-admin dependencies.
Supports local firebase-key.json fallback and native Cloud Run IAM ADC.
"""

import datetime
import os
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

from google.cloud import firestore
from google.oauth2 import service_account
from loguru import logger

DEFAULT_USER_ID = os.getenv("DEFAULT_USER_ID", "default_user")
DEFAULT_GCP_PROJECT = os.getenv("GOOGLE_CLOUD_PROJECT", "spanish-tutor-e7616")

# Leitner SRS intervals in days for Boxes 1-5
LEITNER_INTERVAL_DAYS: Dict[int, int] = {
    1: 1,
    2: 3,
    3: 7,
    4: 14,
    5: 30,
}


def _find_local_key() -> Optional[Path]:
    """Locate firebase-key.json in backend/ or parent repo root for local dev."""
    backend_dir = Path(__file__).resolve().parent.parent
    candidates = [
        backend_dir / "firebase-key.json",
        backend_dir.parent / "firebase-key.json",
    ]
    for path in candidates:
        if path.exists():
            return path
    return None


@lru_cache(maxsize=1)
def get_firestore_client() -> Optional[firestore.Client]:
    """Initialize cached Firestore client (local key fallback -> Cloud Run ADC)."""
    try:
        local_key = _find_local_key()
        if local_key:
            cred = service_account.Credentials.from_service_account_file(str(local_key))
            logger.info(f"Firestore initialized with local service account: {local_key.name}")
            return firestore.Client(credentials=cred)

        logger.info(f"Firestore initialized with native IAM ADC (project={DEFAULT_GCP_PROJECT})")
        return firestore.Client(project=DEFAULT_GCP_PROJECT)
    except Exception as exc:
        logger.error(f"Firestore initialization error: {exc}")
        return None


def _words_collection(db: firestore.Client, user_id: str = DEFAULT_USER_ID):
    return db.collection("users").document(user_id).collection("words")


def save_word(spanish: str, english: str = "", user_id: str = DEFAULT_USER_ID) -> bool:
    """Upsert a vocabulary card in Firestore (designed to run in FastAPI BackgroundTasks)."""
    db = get_firestore_client()
    if not db:
        logger.warning(f"Skipping Firestore save for '{spanish}': client unavailable.")
        return False

    try:
        sp = spanish.strip()
        en = english.strip()
        if not sp:
            return False

        doc_id = sp.lower()
        word_ref = _words_collection(db, user_id).document(doc_id)
        doc = word_ref.get()
        now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

        if doc.exists:
            updates: Dict[str, Any] = {"last_reviewed": now_iso}
            existing = doc.to_dict() or {}
            if en and not existing.get("english"):
                updates["english"] = en
            if "next_review_at" not in existing:
                updates["next_review_at"] = existing.get("next_review") or now_iso
            word_ref.update(updates)
        else:
            word_ref.set({
                "spanish": sp,
                "english": en,
                "box": 1,
                "last_reviewed": now_iso,
                "next_review": now_iso,
                "next_review_at": now_iso,
                "image_url": "",
            })
        return True
    except Exception as exc:
        logger.error(f"Error saving word '{spanish}' to Firestore: {exc}")
        return False


def save_words_batch(words: List[Dict[str, str]], user_id: str = DEFAULT_USER_ID) -> None:
    """Persist multiple extracted [SAVE] words sequentially in a background task."""
    for item in words:
        save_word(
            spanish=item.get("spanish", ""),
            english=item.get("english", ""),
            user_id=user_id,
        )


def _parse_iso_utc(value: Optional[str]) -> Optional[datetime.datetime]:
    if not value or not isinstance(value, str):
        return None
    try:
        dt = datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        return dt
    except ValueError:
        return None


def _serialize_word(doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    next_review_at = data.get("next_review_at") or data.get("next_review")
    return {
        "id": doc_id,
        "spanish": data.get("spanish", doc_id),
        "english": data.get("english", ""),
        "box": int(data.get("box", 1) or 1),
        "last_reviewed": data.get("last_reviewed"),
        "next_review_at": next_review_at,
        "image_url": data.get("image_url", ""),
        "example": data.get("example", ""),
    }


def get_flashcards(user_id: str = DEFAULT_USER_ID) -> Dict[str, Any]:
    """Return due words (next_review_at <= now or unset) plus total/due counts."""
    db = get_firestore_client()
    if not db:
        return {"due_cards": [], "due_count": 0, "total_count": 0, "firestore_connected": False}

    now = datetime.datetime.now(datetime.timezone.utc)
    due_cards: List[Dict[str, Any]] = []
    total_count = 0

    try:
        docs = _words_collection(db, user_id).stream()
        for doc in docs:
            total_count += 1
            data = doc.to_dict() or {}
            serialized = _serialize_word(doc.id, data)
            due_dt = _parse_iso_utc(serialized["next_review_at"])
            if due_dt is None or due_dt <= now:
                due_cards.append(serialized)

        # Sort lowest box first, then earliest due timestamp
        due_cards.sort(key=lambda c: (c["box"], c["next_review_at"] or ""))
        return {
            "due_cards": due_cards,
            "due_count": len(due_cards),
            "total_count": total_count,
            "firestore_connected": True,
        }
    except Exception as exc:
        logger.error(f"Error fetching flashcards from Firestore: {exc}")
        return {"due_cards": [], "due_count": 0, "total_count": 0, "firestore_connected": False}


def update_flashcard_review(
    word_id: str,
    result: str,
    user_id: str = DEFAULT_USER_ID,
) -> Optional[Dict[str, Any]]:
    """Update a word's Leitner box and next_review_at based on 'again' or 'good'."""
    db = get_firestore_client()
    if not db:
        return None

    doc_id = word_id.strip().lower()
    word_ref = _words_collection(db, user_id).document(doc_id)
    doc = word_ref.get()
    if not doc.exists:
        return None

    data = doc.to_dict() or {}
    current_box = int(data.get("box", 1) or 1)
    now = datetime.datetime.now(datetime.timezone.utc)
    now_iso = now.isoformat()

    if result == "again":
        new_box = 1
        next_review_dt = now
    else:
        new_box = min(current_box + 1, 5)
        interval_days = LEITNER_INTERVAL_DAYS.get(new_box, 1)
        next_review_dt = now + datetime.timedelta(days=interval_days)

    next_review_iso = next_review_dt.isoformat()
    updates = {
        "box": new_box,
        "last_reviewed": now_iso,
        "next_review": next_review_iso,
        "next_review_at": next_review_iso,
    }
    word_ref.update(updates)

    merged = {**data, **updates}
    return _serialize_word(doc_id, merged)
