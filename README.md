# 🇪🇸 Spanish Tutor AI

An interactive, AI-powered Spanish language voice tutor and spaced-repetition flashcard web application built with a decoupled **FastAPI** backend and a mobile-first **Vite + React + TypeScript + Tailwind CSS** SPA. Designed to help advanced beginners (focusing on Latin American Spanish) practice natural conversation for real-world scenarios, television, and film.

---

## 📸 Architecture Overview

```text
+-------------------------------------------------------------------+
|      Vite + React + Tailwind SPA (`frontend/` on Cloudflare)      |
|   Locked 100dvh Mobile Shell · Light / Dark / System Theme Mode   |
+-------------------------------------------------------------------+
          |                                           |
Tab 1: 💬 Conversation                      Tab 2: 🎴 Flashcards
-----------------------                     -----------------------
* MediaRecorder Push-to-Talk Mic            * 3D CSS Flip Leitner Cards
* Auto-Collapsing 16:9 Hero Banner          * Due Today + Starter Decks
* Zero-Flicker English Translation          * Inline Non-Flipping TTS
* Settings Drawer (Persona/Rigor/Speed)     * Optimistic Again / Good SRS
          \                                           /
           +--------------------+--------------------+
                                | HTTPS / REST (`VITE_API_BASE_URL`)
                                v
+-------------------------------------------------------------------+
|         FastAPI Service (`backend/` on Google Cloud Run)          |
|  * Single-Pass Gemini Flash-Lite Multimodal JSON (`/api/chat`)    |
|  * Edge Neural TTS + Google Translate Fallback (`/api/tts`)       |
|  * FastAPI BackgroundTasks Vocab Persistence (`/api/flashcards`)  |
+-------------------------------------------------------------------+
                                | Native IAM ADC
                                v
                +-------------------------------+
                |   Firebase Cloud Firestore    |
                +-------------------------------+
```

## 🚀 Key Features

* **Interactive Voice Tutor ("Gabby" & "Mateo"):** Speak directly to the app using a circular push-to-talk button (`MediaRecorder` API) or tap `✎` to type. Your tutor responds in conversational Latin American Spanish while adapting grammar corrections to your chosen **Feedback Rigor** (`Soft`, `Balanced`, `Strict`).
* **Zero-Flicker Mobile UI (`100dvh` Shell):** The hero banner displays a 16:9 tutor card on turns 0–1 and smoothly collapses into a compact 48px status bar on turn 2+. Includes a slide-over **Settings Drawer** (`⚙️`) and **Light / Dark / System** theme persistence.
* **High-Fidelity Neural Speech:** Powered by Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural` for Gabby, `es-MX-JorgeNeural` for Mateo) with client-side audio caching, speed pacing (`0.8x`, `1.0x`, `1.2x`), and automatic Google Translate TTS fallback.
* **Automated Vocabulary Capture:** When you struggle with a word or use "Spanglish," Gemini appends a hidden `[SAVE: spanish | english]` tag. FastAPI strips the tag, displays a subtle `Saved: "word"` pill in the chat bubble, increments the live `Flashcards` badge, and persists the card to Firestore via `BackgroundTasks`.
* **3D Leitner Spaced Repetition (Boxes 1–5):** Flip interactive 3D flashcards on tap, listen to pronunciation inline (`🔊`) without flipping the card, and grade with **Again (Box 1)** or **Good (Box + 1)** (1d → 3d → 7d → 14d → 30d intervals) alongside built-in starter decks (*Numbers 1–10*, *Days & Months*, *Body Parts*).

## 🛠️ Tech Stack

* **Frontend (`frontend/`):** React 19, TypeScript, Vite 6, Tailwind CSS v4, `lucide-react`, `@cloudflare/vite-plugin`, Cloudflare Workers Static Assets (`wrangler.jsonc`).
* **Backend (`backend/`):** Python 3.11+, FastAPI, Uvicorn, `google-genai` (`gemini-flash-lite-latest` primary with `gemini-3.5-flash-lite` & `gemini-3.8-flash` fallbacks), `edge-tts`, `pyyaml`, `pydantic`, `loguru`.
* **Database:** Google Cloud Firestore (`google-cloud-firestore` via native Cloud Run IAM Application Default Credentials or local `firebase-key.json`).

## 💻 Local Development

Run the backend and frontend in two terminals:

### 1. FastAPI Backend (`http://localhost:8080`)
```bash
cd backend
../.venv/bin/uvicorn main:app --reload --port 8080
```
*(Interactive OpenAPI docs available at `http://localhost:8080/docs`.)*

### 2. Vite React Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
