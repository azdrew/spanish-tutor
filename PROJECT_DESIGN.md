# SPANISH TUTOR APP: ARCHITECTURE & UI BLUEPRINT (`PROJECT_DESIGN.md`)

## 1. Project Overview & Target Audience

* **Goal:** A responsive, zero-flicker mobile-first Spanish conversation tutor and Leitner Spaced Repetition System (SRS) flashcard web app powered by a decoupled FastAPI backend and Vite/React SPA.
* **Target Level & Dialect:** Advanced beginner (A2 equivalent) focused on Latin American Spanish for real-world conversation, travel, television, and film.
* **UI Language:** All UI labels, buttons, tooltips, and settings are presented in clear **English** for beginner accessibility, while tutor conversation and flashcards provide immersive Spanish practice.

---

## 2. Praktika-Inspired Design System & Shell

* **Locked Mobile Viewport:** `h-[100dvh] w-full max-w-md mx-auto flex flex-col overflow-hidden` — centered card frame on desktop, edge-to-edge native-app feel on mobile browsers (PWA manifest included).
* **Appearance Modes:** Class-based Tailwind v4 dark mode (`Light`, `Dark`, and `System` auto-detection) persisted in `localStorage` with dynamic `<meta name="theme-color">` updates.
* **Top Navigation (`TopNav.tsx`):**
  * Segmented control toggling between **Conversation** and **Flashcards** (with a live numeric `dueCount` badge that increments immediately when new `[SAVE]` vocabulary is captured).
  * `⚙️` **Settings** button opening `SettingsDrawer.tsx`.

```text
+----------------------------------------------------------------------+
|  [ 💬 Conversation ]   [ 🎴 Flashcards (7) ]                  [ ⚙️ ] |
+----------------------------------------------------------------------+
|  DYNAMIC HERO BANNER (`HeroBanner.tsx`)                              |
|  Turns 0-1: 16:9 Persona Banner + Gabby/Mateo & Speed Overlays       |
|  Turns 2+ : 48px Slim Bar [ 👤 ● Gabby • MX ]    [ 0.8x 1.0x 1.2x ]  |
+----------------------------------------------------------------------+
|  SCROLLABLE CHAT FEED (`ChatFeed.tsx` + `MessageBubble.tsx`)         |
|                                                                      |
|   +---------------------------------------------------+              |
|   | ¡Hola! Soy Gabby. ¿De qué te gustaría hablar hoy? |              |
|   | [ ▶ Listen ]   [ 文A Translate ]                  |              |
|   +---------------------------------------------------+              |
|                                                                      |
|                     +---------------------------------------------+  |
|                     | Hola Gabby, hoy tuve que wake up muy early. |  |
|                     +---------------------------------------------+  |
|                                                                      |
|   +---------------------------------------------------+              |
|   | ¡Qué pesado! En español decimos "madrugar".       |              |
|   | [ ▶ Listen ]   [ 文A Hide ]                       |              |
|   | > How rough! In Spanish we say "to wake up early".|              |
|   | [ + Saved: "madrugar" (to wake up early) ]        |              |
|   +---------------------------------------------------+              |
+----------------------------------------------------------------------+
|  PINNED VOICE DOCK (`VoiceDock.tsx`)                                 |
|                        ( 🎙️ )                         [ ✎ ]          |
+----------------------------------------------------------------------+
```

---

## 3. View Specifications

### View 1: Conversation (`HeroBanner`, `ChatFeed`, `MessageBubble`, `VoiceDock`)
* **Auto-Collapsing Hero:** Full 16:9 banner on turns 0–1; collapses smoothly on turn 2 into a compact 48px status bar to maximize vertical chat height.
* **Asymmetric Chat Bubbles:**
  * **Tutor (Left):** Soft slate/dark-slate card with Spanish reply, inline `Listen` TTS button (cached `Blob` object URLs per message/voice/speed), collapsible `文A Translate` / `Hide` translation block, and emerald `Saved: "word"` pills.
  * **User (Right):** Vibrant violet (`#7026ED`) bubble displaying the clean speech transcript.
  * **Typing Pulse:** Centered 3-dot animation (`•••`) while awaiting `/api/chat`.
* **Push-to-Talk & Text Fallback:** Circular mic button using `MediaRecorder` (`audio/webm;codecs=opus` / `audio/mp4` fallback) with pulsing red active ring, plus `✎` button swapping to a slim text input form.

### View 2: Interactive Leitner Flashcards (`FlashcardView`, `LeitnerCard`)
* **Deck Selector & Progress:** Horizontally scrollable pills for **Due Today (N)** (live Firestore queue) and `config.yaml` starter decks (*Numbers 1–10*, *Days & Months*, *Body Parts*), paired with a thin session progress bar.
* **3D Flip Card:** CSS `perspective: 1000px` + `rotateY(180deg)` card flip on tap or keyboard `Enter`/`Space`:
  * **Front:** Color-coded `Box 1–5` pill, non-flipping `🔊` TTS button (`e.stopPropagation()`), Spanish term, and `"Tap to flip"` cue.
  * **Back:** Box pill, `🔊` TTS button, English translation, and optional context sentence.
* **Review Controls:** Full-width **Show Answer** button before flip; equal-width **Again (Box 1)** and **Good (Box + 1)** buttons after flip with optimistic UI updates and background `PATCH /api/flashcards/{word_id}` persistence.

### Settings Slide-Over Drawer (`SettingsDrawer.tsx`)
* **Appearance:** `Light` / `Dark` / `System`.
* **Tutor Persona:** Gabby (`es-MX-DaliaNeural`) or Mateo (`es-MX-JorgeNeural`).
* **Feedback Rigor:** `Balanced`, `Soft`, or `Strict` (passed to Gemini system prompt).
* **Voice Controls:** Speech Speed (`0.8x`, `1.0x`, `1.2x`) and Auto-play tutor voice toggle.
* **Diagnostics:** Active Streak card and collapsible System Health Check (FastAPI + Firestore connection status).

---

## 4. Monorepo Directory Structure

```text
spanish-tutor/
├── assets/                       # Source persona avatars & 16:9 banners
├── backend/
│   ├── main.py                   # FastAPI app, CORS, static /assets, and API routes
│   ├── config.yaml               # Personas (Gabby/Mateo) & preset starter decks
│   ├── services/
│   │   ├── gemini_service.py     # Single-pass audio/text -> structured JSON turn
│   │   ├── tts_service.py        # Async Edge Neural TTS + Google Translate fallback
│   │   └── firestore_service.py  # Native Firestore client + Leitner SRS queries
│   ├── Dockerfile                # Lean python:3.11-slim + uvicorn on port 8080
│   ├── .dockerignore             # Excludes secrets, .git, .venv, docs, and *.md
│   └── requirements.txt          # Lean FastAPI dependency list
├── frontend/
│   ├── public/
│   │   ├── assets/               # Static persona avatars & banners for SPA
│   │   └── manifest.json         # Mobile PWA manifest
│   ├── src/
│   │   ├── App.tsx               # 100dvh shell, theme sync, chat & flashcard state
│   │   ├── index.css             # Tailwind v4, dark variant, typing & 3D flip utilities
│   │   ├── components/
│   │   │   ├── TopNav.tsx
│   │   │   ├── HeroBanner.tsx
│   │   │   ├── ChatFeed.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   ├── VoiceDock.tsx
│   │   │   ├── FlashcardView.tsx
│   │   │   ├── LeitnerCard.tsx
│   │   │   └── SettingsDrawer.tsx
│   │   └── lib/
│   │       └── api.ts            # Typed fetch client for FastAPI backend
│   ├── .env.example              # Local API base URL template
│   ├── .env.production           # Production Cloud Run API base URL
│   ├── wrangler.jsonc            # Cloudflare Worker static SPA config
│   ├── vite.config.ts            # Vite + React + Tailwind + Cloudflare plugin
│   └── package.json
└── docs/
    ├── CHECKPOINT_3_SPEC.md      # Checkpoint 3 decoupled architecture specification
    ├── firebase_schema.md        # Cloud Firestore collection & field schema
    ├── snippets_catalog.md       # Reference snippets
    └── sprint_backlog.md         # Project checkpoints & task roadmap
```
