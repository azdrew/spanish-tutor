"""Text-to-Speech service using Microsoft Edge Neural TTS with Google Translate fallback.

Extracted from tutor.py as async-native for FastAPI.
"""

import re
from typing import Optional

import httpx
from loguru import logger

try:
    import edge_tts
    HAS_EDGE_TTS = True
except ImportError:
    HAS_EDGE_TTS = False

DEFAULT_VOICE = "es-MX-DaliaNeural"


def _rate_to_edge_str(rate: float) -> str:
    """Map numeric playback rate (e.g. 0.8, 1.0, 1.2) to Edge TTS percentage string."""
    clamped = max(0.5, min(2.0, float(rate)))
    pct = round((clamped - 1.0) * 100)
    return f"{pct:+d}%"


def _clean_tts_text(text: str) -> str:
    clean = re.sub(r"\[.*?\]", "", text)
    clean = re.sub(r"[*_#`~]", "", clean).strip()
    return clean


async def _google_translate_tts(clean_text: str) -> Optional[bytes]:
    try:
        tts_text = clean_text[:300]
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(
                "https://translate.google.com/translate_tts",
                params={
                    "ie": "UTF-8",
                    "tl": "es",
                    "client": "tw-ob",
                    "q": tts_text,
                },
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
            )
            res.raise_for_status()
            return res.content
    except Exception as exc:
        logger.error(f"Fallback Google TTS generation error: {exc}")
        return None


async def synthesize_speech(
    text: str,
    voice: str = DEFAULT_VOICE,
    rate: float = 1.0,
) -> Optional[bytes]:
    """Generate MP3 speech bytes via Edge Neural TTS, falling back to Google Translate TTS."""
    clean = _clean_tts_text(text)
    if not clean:
        return None

    edge_rate = _rate_to_edge_str(rate)
    edge_voice = voice or DEFAULT_VOICE

    # 1. Primary Engine: Microsoft Edge Neural TTS
    if HAS_EDGE_TTS:
        try:
            communicate = edge_tts.Communicate(clean, edge_voice, rate=edge_rate)
            audio_data = bytearray()
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    audio_data.extend(chunk["data"])
            audio_bytes = bytes(audio_data)
            if audio_bytes and len(audio_bytes) > 500:
                return audio_bytes
        except Exception as exc:
            logger.warning(f"Edge TTS error ({exc}). Falling back to Google TTS...")

    # 2. Fast Reliable Fallback: Google Translate TTS via async httpx
    return await _google_translate_tts(clean)
