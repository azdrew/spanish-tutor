# SPANISH TUTOR APP: MASTER ARCHITECTURE & CONTEXT

## 1. Project Overview & Environment

* **Architecture:** Decoupled monorepo (`backend/` FastAPI REST API + `frontend/` Vite/React/TypeScript/Tailwind SPA).
* **Configuration:** `backend/config.yaml` (Personas, system instructions, and preset starter decks).
* **Database / Cloud State:** Firebase Cloud Firestore (`google-cloud-firestore`, no `firebase-admin`).
* **Deployment & Execution:**
  * **Local:** FastAPI via `uvicorn main:app --reload --port 8080` + Vite dev server on `http://localhost:5173`.
  * **Backend Cloud:** Google Cloud Run via lean `backend/Dockerfile` (`python:3.11-slim`, Port 8080, native IAM Application Default Credentials).
  * **Frontend Cloud:** Cloudflare Workers Static Assets via `frontend/wrangler.jsonc` (`azdrew-spanish-tutor`) with production `VITE_API_BASE_URL` pointing to Cloud Run.

---

## 2. API Configuration, Speech & Secrets Management

* **LLM Engine (`backend/services/gemini_service.py`):**
  * Uses `google-genai` connecting to `gemini-flash-lite-latest` (primary), with automatic fallbacks to `gemini-3.5-flash-lite` and `gemini-3.8-flash`.
  * Single-pass structured JSON response (`application/json`) returning `transcription`, `reply`, and `translation` in one round-trip, plus regex extraction for `[SAVE: spanish | english]` vocabulary tags.
* **Speech Engine (`backend/services/tts_service.py`):**
  * Async-native Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural` for Gabby, `es-MX-JorgeNeural` for Mateo).
  * Maps numeric playback rates (`0.8`, `1.0`, `1.2`) directly to Edge TTS rate modifiers (`-20%`, `+0%`, `+20%`), streaming `audio/mpeg` bytes with automatic Google Translate TTS fallback.
* **Background Persistence & Credentials (`backend/services/firestore_service.py`):**
  * Replaces daemon threads with FastAPI `BackgroundTasks` so Cloud Run keeps CPU allocated until Firestore `[SAVE]` writes complete.
  * Checks local `firebase-key.json` first for local dev, falling back to Cloud Run IAM Application Default Credentials (`GOOGLE_CLOUD_PROJECT="spanish-tutor-e7616"`).
  * `GEMINI_API_KEY` and `ALLOWED_ORIGINS` are configured via environment variables (`.env` locally, Cloud Run env vars/secrets in production).

---

## 3. REST API Contract (`backend/main.py`)

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Cloud Run health check (`{ "status": "ok" }`). |
| `/api/config` | `GET` | Returns personas (`Gabby`, `Mateo`) and `starter_decks` from `config.yaml`. |
| `/api/chat` | `POST` | `multipart/form-data` (`persona_id`, `history`, `audio` or `text`, `feedback_rigor`) -> `{ transcript, reply, translation, saved_words }`. |
| `/api/tts` | `POST` | JSON `{ text, voice, rate }` -> streams `audio/mpeg`. |
| `/api/flashcards` | `GET` | Returns due Firestore words (`next_review_at <= now`) plus `due_count` and `total_count`. |
| `/api/flashcards/{word_id}` | `PATCH` | JSON `{ result: "again" \| "good" }` -> updates Leitner `box` (1–5) and `next_review_at`. |

---

## 4. Database Schema (Firebase Firestore)

* **Base Reference:** `users/default_user/`
* **Subcollection:** `words/` *(Document ID = lowercased Spanish word/phrase)*
  * `spanish` (`string`): Display Spanish word or phrase.
  * `english` (`string`): English translation.
  * `box` (`int`, 1–5): Leitner SRS box (`1`=1d, `2`=3d, `3`=7d, `4`=14d, `5`=30d).
  * `last_reviewed` (`ISO-8601 UTC string`): Timestamp of last review.
  * `next_review_at` (`ISO-8601 UTC string`): Timestamp when next due (maintains backward compatibility with legacy `next_review`).
  * `image_url` (`string`): Optional media URL.

---

## 5. Frontend UI Architecture (`frontend/src/`)

* **Shell (`App.tsx`):** Locked `h-[100dvh] max-w-md mx-auto flex flex-col overflow-hidden` viewport so the document itself never scrolls, with Light / Dark / System theme mode synced to `<html class="dark">` and `localStorage`.
* **Top Navigation (`TopNav.tsx`):** Segmented tab bar (`Conversation` | `Flashcards` with live `dueCount` badge) plus `⚙️` Settings button.
* **Conversation View:**
  * `HeroBanner.tsx`: 16:9 persona banner with persona & speed pills on turns 0–1; collapses smoothly to a 48px status bar (`● Gabby • MX` + `0.8x / 1.0x / 1.2x`) on turn 2+.
  * `ChatFeed.tsx` & `MessageBubble.tsx`: Independent scrollable message feed with left-aligned tutor bubbles (inline `Listen` TTS replay, zero-flicker `文A Translate` / `Hide` drawer, `Saved: "word"` pills), right-aligned violet user transcript bubbles, and centered `•••` typing indicator.
  * `VoiceDock.tsx`: Pinned bottom bar with centered circular `MediaRecorder` push-to-talk mic button (pulsing red ring while recording) and `✎` toggle for text input mode.
* **Flashcards View (`FlashcardView.tsx` & `LeitnerCard.tsx`):**
  * Horizontally scrollable deck selector pills (`Due Today (N)` + `config.yaml` starter decks) and session progress bar.
  * 3D CSS `rotateY(180deg)` flip card with color-coded `Box 1–5` badge and non-flipping `🔊` TTS button (`e.stopPropagation()`).
  * Bottom dock: **Show Answer** before flip -> optimistic **Again (Box 1)** and **Good (Box + 1)** controls after flip.
* **Settings Drawer (`SettingsDrawer.tsx`):** Slide-over drawer for Appearance (`Light` / `Dark` / `System`), Tutor Persona, Feedback Rigor (`Balanced` / `Soft` / `Strict`), Speech Speed, Auto-play voice toggle, Active Streak, and System Health Check.
