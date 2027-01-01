# Checkpoint 3 Specification: Decoupled FastAPI Backend + Vite/React Frontend

## Objective
Migrate the AI Spanish Tutor off Streamlit into a decoupled architecture:
- **Backend (`backend/`):** Lean FastAPI service on Google Cloud Run (Port 8080, native IAM ADC) to cut cold-start latency to ~1–2s and eliminate Streamlit's rerun overhead.
- **Frontend (`frontend/`):** Mobile-first Vite + React + Tailwind SPA on Cloudflare Pages for zero-flicker voice interaction, smooth UI transitions, and interactive Leitner flashcards (Task 2.7).

**Agent Execution Rule:** Work **one phase at a time**. Read the existing Checkpoint 2 `tutor.py`, `config.yaml`, and Firestore schema before writing code so all working prompts, personas, and document field names are preserved accurately. Do not delete or break the existing Streamlit app on `main`; all work happens on branch `checkpoint-3-fastapi`.

---

## 1. Target Monorepo Layout

```text
spanish-tutor/
├── backend/
│   ├── main.py                   # FastAPI app, CORS, and route definitions
│   ├── config.yaml               # Existing personas (Gabby/Mateo) & starter decks
│   ├── services/
│   │   ├── gemini_service.py     # Extracted single-pass audio/text -> JSON loop
│   │   ├── tts_service.py        # Extracted edge-tts + Google Translate fallback
│   │   └── firestore_service.py  # Extracted ADC Firestore client + Leitner queries
│   ├── Dockerfile                # Lean python:3.11-slim + uvicorn (no build-essential)
│   ├── .dockerignore             # Excludes .git, .env, firebase-key.json, docs/, *.md
│   └── requirements.txt          # FastAPI stack (no streamlit, no firebase-admin)
├── frontend/
│   ├── public/
│   │   ├── assets/               # Persona avatars & 16:9 banners
│   │   └── manifest.json         # Basic PWA manifest for mobile home-screen install
│   ├── src/
│   │   ├── App.tsx               # 100dvh flex shell, theme sync, active tab & persona state
│   │   ├── components/
│   │   │   ├── TopNav.tsx        # Segmented control (Conversation | Flashcards + Due badge + Settings)
│   │   │   ├── HeroBanner.tsx    # 16:9 hero banner -> 48px status bar transition (turn >= 2)
│   │   │   ├── ChatFeed.tsx      # Auto-scrolling chat history + typing pulse (•••)
│   │   │   ├── MessageBubble.tsx # Asymmetric bubbles, inline replay, 文A Translate, + Saved pill
│   │   │   ├── VoiceDock.tsx     # Circular MediaRecorder mic button + ✎ text-input toggle
│   │   │   ├── FlashcardView.tsx # Deck pills (Due Today + starter decks), progress bar
│   │   │   ├── LeitnerCard.tsx   # 3D CSS flip card + inline TTS + Again/Good dock controls
│   │   │   └── SettingsDrawer.tsx# Slide-over Settings (Light/Dark/System, Persona, Rigor, Speed)
│   │   └── lib/
│   │       └── api.ts            # Typed fetch wrapper for the Cloud Run FastAPI backend
│   ├── .env.example              # VITE_API_BASE_URL=http://localhost:8080
│   ├── .env.production           # Production Cloud Run backend URL
│   ├── wrangler.jsonc            # Cloudflare Worker static SPA configuration
│   └── package.json              # Vite + React + TypeScript + Tailwind CSS + Wrangler
└── docs/
    └── CHECKPOINT_3_SPEC.md
```

---

## 2. Backend Specification (`backend/`)

### Core Refactoring Rules
1. **Extract, don't rewrite:** Move the working `google-genai` (`gemini-flash-lite-latest` + fallbacks `gemini-3.5-flash-lite`, `gemini-3.8-flash`), `edge-tts` (`es-MX-DaliaNeural`, `es-MX-JorgeNeural`), and `google-cloud-firestore` logic out of `tutor.py` into `backend/services/` with zero `streamlit` imports.
2. **Replace `threading.Thread` with FastAPI `BackgroundTasks`:** Cloud Run throttles CPU once an HTTP response finishes, which can drop daemon threads. Schedule Firestore `[SAVE: spanish | english]` upserts via FastAPI `BackgroundTasks` so the container stays active until the write completes.
3. **Drop `firebase-admin`:** Use `google-cloud-firestore` directly. Keep the local `firebase-key.json` fallback for local dev and native IAM Application Default Credentials (`project="spanish-tutor-e7616"`) for Cloud Run.
4. **CORS:** Configure `CORSMiddleware` to allow `http://localhost:5173` (local Vite dev) and `https://spanish-tutor.andrewsandstrom.com` (production), controlled via an `ALLOWED_ORIGINS` env var.
5. **Lean Container:**
   - Base image: `FROM python:3.11-slim`
   - Do **not** install `build-essential`.
   - Do **not** set `PYTHONDONTWRITEBYTECODE=1`; use `pip install --no-cache-dir --compile -r requirements.txt`.
   - Entrypoint: `uvicorn main:app --host 0.0.0.0 --port 8080`
   - `.dockerignore` must explicitly exclude `firebase-key.json`, `.env`, `.git`, `.venv`, `docs/`, and `*.md`.

### API Contract

#### `GET /api/health`
Returns `{ "status": "ok" }` for Cloud Run health checks.

#### `GET /api/config`
Returns personas and starter decks loaded from `config.yaml`:
```json
{
  "personas": [
    { "id": "gabby", "name": "Gabby", "voice": "es-MX-DaliaNeural", "region": "MX", "banner_url": "..." },
    { "id": "mateo", "name": "Mateo", "voice": "es-MX-JorgeNeural", "region": "MX", "banner_url": "..." }
  ],
  "starter_decks": [
    { "id": "numbers", "name": "Numbers 1–10", "cards": [] }
  ]
}
```

#### `POST /api/chat`
Accepts `multipart/form-data`:
- `persona_id`: string (`"gabby"` | `"mateo"`)
- `history`: JSON-encoded array of recent `{ role, text }` turns
- `audio`: optional uploaded audio blob (`audio/webm` or `audio/mp4`)
- `text`: optional string (used when the user taps the `✎` text-input toggle)

Behavior:
- Runs the single-pass `google-genai` structured JSON prompt.
- Parses any hidden `[SAVE: spanish | english]` tags, strips them from the visible reply, and queues Firestore upserts to `users/default_user/words/` via `BackgroundTasks` (initializing `box: 1` and `next_review_at` if new).
- Returns:
```json
{
  "transcript": "Hola, hoy tuve que madrugar mucho.",
  "reply": "¡Qué pesado! ¿A qué hora te levantaste?",
  "translation": "How rough! What time did you get up?",
  "saved_words": [
    { "id": "madrugar", "spanish": "madrugar", "english": "to wake up early" }
  ]
}
```

#### `POST /api/tts`
Accepts JSON:
```json
{
  "text": "¡Qué pesado! ¿A qué hora te levantaste?",
  "voice": "es-MX-DaliaNeural",
  "rate": 1.0
}
```
Behavior:
- Generates speech via `edge-tts` (mapping `0.8`, `1.0`, `1.2` to `-20%`, `+0%`, `+20%`) with Google Translate fallback if needed.
- Streams `audio/mpeg` bytes directly.

#### `GET /api/flashcards`
Returns due Firestore words (`users/default_user/words/` where `next_review_at <= now` or unset) plus total counts for the `Due Today` badge.

#### `PATCH /api/flashcards/{word_id}`
Accepts JSON:
```json
{ "result": "again" }
```
(`"again"` resets `box = 1`, due immediately/tomorrow; `"good"` increments `box = min(box + 1, 5)` and sets `next_review_at` using Leitner intervals: Box 1 = 1d, Box 2 = 3d, Box 3 = 7d, Box 4 = 14d, Box 5 = 30d). Returns the updated word document.

---

## 3. Frontend Specification (`frontend/`)

### Shell & Visual System
- **Viewport:** Lock app to `h-[100dvh] flex flex-col overflow-hidden` (`max-w-md mx-auto` centered on desktop, full-bleed on mobile) so the page itself never scrolls.
- **Top Nav (`TopNav.tsx`):** Segmented toggle for `Conversación` and `Flashcards` with a live numeric badge on `Flashcards` showing `dueCount` (increments immediately when `saved_words` returns from `/api/chat`).

### Conversación View
- **Auto-Collapsing Hero (`HeroBanner.tsx`):** Displays a 16:9 persona banner with persona switcher on turns 0–1. At `turn >= 2`, smoothly transitions via CSS into a compact 48px status bar (`● Gabby • MX` + playback speed selector `0.8x / 1.0x / 1.2x`).
- **Chat Feed (`ChatFeed.tsx` + `MessageBubble.tsx`):**
  - Independent scrollable middle container (`flex-1 overflow-y-auto`).
  - Left-aligned tutor bubbles: Spanish text, inline `▶` audio replay button (calls `/api/tts` at selected speed), inline `文A Traducir` / `Ocultar` toggle that expands/collapses the English translation cleanly inside the bubble, and a subtle muted pill (`+ Saved: "word"`) when `saved_words` is non-empty.
  - Right-aligned user bubbles: Transcribed Spanish text only (no audio player clutter).
  - Centered `•••` typing pulse while awaiting `/api/chat`.
- **Voice Dock (`VoiceDock.tsx`):**
  - Pinned ~80px bottom bar.
  - Centered circular push-to-talk button using the browser `MediaRecorder` API (tap to start/stop recording, pulsing red ring while active).
  - Subtle `✎` pencil icon on the right; tapping swaps the dock to a slim text input bar with Send and `✕` to return to voice mode.

### Flashcards View (Task 2.7 — Leitner Review)
- **Deck Selector:** Horizontally scrollable pills (`Due Today (N)` + `config.yaml` starter decks) with a thin review progress bar underneath.
- **3D Flip Card (`LeitnerCard.tsx`):**
  - CSS `perspective` + `rotateY(180deg)` flip on card tap.
  - **Front:** Box badge (`Box 1–5`), `🔊` TTS button (`e.stopPropagation()` so it plays audio without flipping), Spanish word/phrase, `"tap to flip"` hint.
  - **Back:** Box badge, `🔊` TTS button, English translation, example/context sentence if available.
- **Bottom Controls:**
  - Before flip: Single full-width **Show Answer** button.
  - After flip: Equal-width **Again (Box 1)** and **Good (Box + 1)** buttons. Both update UI state optimistically and fire `PATCH /api/flashcards/{word_id}` in the background.

---

## 4. Phased Execution Checklist

### Phase 1: Backend Extraction & Local Verification
- [x] Create branch `checkpoint-3-fastapi`.
- [x] Scaffold `backend/` and extract `gemini_service.py`, `tts_service.py`, and `firestore_service.py` from `tutor.py`.
- [x] Implement `backend/main.py` with the 5 endpoints (`/api/health`, `/api/config`, `/api/chat`, `/api/tts`, `/api/flashcards`) and `BackgroundTasks` vocab capture.
- [x] Write lean `backend/Dockerfile`, `backend/.dockerignore`, and `backend/requirements.txt` (no `streamlit`, no `firebase-admin`, no `build-essential`).
- [x] **Verify:** Run `uvicorn main:app --reload --port 8080` locally and confirm `/api/health`, `/api/config`, `/api/tts`, and `/api/flashcards` respond cleanly.

### Phase 2: Frontend Scaffold & Voice Loop
- [x] Scaffold `frontend/` with Vite + React + TypeScript + Tailwind.
- [x] Build `App.tsx`, `TopNav.tsx`, `HeroBanner.tsx`, `ChatFeed.tsx`, `MessageBubble.tsx`, and `VoiceDock.tsx`.
- [x] Wire `lib/api.ts` to `VITE_API_BASE_URL` and test end-to-end voice recording (`MediaRecorder`), `/api/chat`, auto-playback via `/api/tts` at `0.8x / 1.0x / 1.2x`, and `✎` text fallback locally.
- [x] **Verify:** Confirm hero banner collapses cleanly on turn 2, `文A Traducir` toggles with zero flicker, and `[SAVE]` tags appear in Firestore and increment the Flashcards badge.

### Phase 3: Interactive Leitner Flashcards (Task 2.7)
- [x] Build `FlashcardView.tsx` and `LeitnerCard.tsx`.
- [x] Connect `GET /api/flashcards` and optimistic `PATCH /api/flashcards/{word_id}` updates for **Again** and **Good**.
- [x] Wire starter decks from `/api/config` alongside the live `Due Today` Firestore queue.
- [x] **Verify:** Flip a card, play inline `🔊` TTS without flipping, mark **Good** / **Again**, refresh the page, and confirm updated Leitner box and `next_review_at` persisted in Firestore.

### Phase 4: Deployment, DNS Cutover & Doc Sync
- [x] Deploy `backend/` to Cloud Run (ensure Startup CPU boost remains enabled) and verify cold-start latency.
- [x] Deploy `frontend/` to Cloudflare (`azdrew-spanish-tutor`) with `VITE_API_BASE_URL` pointing to the Cloud Run backend URL.
- [x] Point `spanish-tutor.andrewsandstrom.com` to Cloudflare (and optionally map `api-tutor.andrewsandstrom.com` to Cloud Run).
- [x] Update `README.md`, `PROJECT_CONTEXT.md`, `PROJECT_DESIGN.md`, `PROJECT_TUTOR_CLOUD.md`, and `docs/sprint_backlog.md` to reflect Checkpoint 3 and Task 2.7 completion before merging to `main`.