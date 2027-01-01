# SPANISH TUTOR: SPRINT BACKLOG & ROADMAP

---

## 🎯 [x] CHECKPOINT 1: First Publish on Streamlit Cloud
**Goal:** Prove the end-to-end pipeline works (Mac -> GitHub -> Streamlit Cloud) with a clean connection to Firestore and Gemini before adding complex UI.

* [x] **Task 1.1:** Remove legacy CLI prototype code from `tutor.py`.
* [x] **Task 1.2:** Add all required imports from `requirements.txt` (`streamlit`, `google-genai`, `google-cloud-firestore`, `pyyaml`, `loguru`).
* [x] **Task 1.3:** Configure resilient secrets resolution (`st.secrets` with `.env` / `firebase-key.json` fallback).
* [x] **Task 1.4:** Deploy to Streamlit Community Cloud and verify the initial UI loads successfully on a mobile browser.

---

## 🎯 [x] CHECKPOINT 1.5: Tab 1 UX Polish
**Goal:** Changes from stakeholder review of the live mobile conversation interface.

* [x] **Task 1.5.1:** Remove microphone emoji from Push to Talk widget to prevent tap target confusion.
* [x] **Task 1.5.2:** Add animated 3-dot messaging status indicator (•••) while Gabby is formulating a response.
* [x] **Task 1.5.3:** Position Push to Talk button cleanly at the bottom of the conversation feed to eliminate clutter.
* [x] **Task 1.5.4:** Add mobile virtual keyboard auto-scroll avoidance and bottom padding so text input is never obscured.

---

## 🎯 [x] CHECKPOINT 1.6: Praktika UI Enhancements (Auto-Collapse & Voice-First Input)
**Description:** Implement Praktika-style mobile layout improvements to reclaim screen height and streamline conversation.

* [x] **Task 1.6.1:** Add turn-counter state logic to auto-collapse the hero banner after 2 user turns.
* [x] **Task 1.6.2:** Swap user raw audio players for transcribed speech text bubbles with inline audio replay.
* [x] **Task 1.6.3:** Implement `show_text_input` toggle state in bottom bar (push-to-talk default + text toggle with auto-dismiss).
* [x] **Task 1.6.4:** Update Gemini generation prompt to return structured JSON containing both `transcription` and `reply`.
* [x] **Task 1.6.5:** Vertically and horizontally center 3-dot typing pulse animation inside tutor chat bubble without nested borders.
* [x] **Task 1.6.6:** Move Firestore vocabulary saving off the main request path to eliminate multi-turn UI rendering freezes.
* [x] **Task 1.6.7:** Replace quota-limited Gemini TTS with Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural`), adding Google Translate TTS fallback for unlimited high-fidelity speech.
* [x] **Task 1.6.8:** Pin circular Push-to-Talk button to viewport bottom center with mobile keyboard clearance.
* [x] **Task 1.6.9:** Change UI screen labels, tooltips, and status messages from Spanish to English for beginners.

---

## 🎯 [x] CHECKPOINT 1.7: Containerize & Deploy to Google Cloud Run
**Goal:** Containerize the application and support Cloud Run's serverless environment with IAM Application Default Credentials.

* [x] **Task 1.7.1:** Update secrets handling (`os.getenv` priority and Cloud Run native ADC Firestore initialization).
* [x] **Task 1.7.2:** Container pipeline and deployment configuration (`Dockerfile` optimized for Cloud Run on port 8080).

---

## 🎯 [x] CHECKPOINT 2: The MVP (Conversations & Flashcard Foundation)
**Goal:** Deliver the core value proposition—talking to Gabby and saving words to a spaced repetition deck—using the Praktika-inspired layout.

* [x] **Task 2.1:** Create `config.yaml` to store `personas` (Gabby/Mateo) and `preset_decks` starter datasets.
* [x] **Task 2.2:** Build View 1 ("Conversation") with the compact 16:9 tutor banner, chat feed, and push-to-talk widget.
* [x] **Task 2.3:** Integrate `google-genai` with `gemini-flash-lite-latest` and `gemini-3.5-flash-lite` to process raw audio bytes/text and return conversational Spanish responses.
* [x] **Task 2.4:** Implement automated vocabulary capture: parse `[SAVE: spanish | english]` tags via regex and asynchronously upsert to Firestore `words/` subcollection.
* [x] **Task 2.5:** Add inline spoken tutor TTS audio playback (`Listen`) and zero-flicker English translation toggle (`文A Translate`) to chat bubbles.
* [x] **Task 2.6:** Build View 2 ("Flashcards") navigation via segmented top bar, showing starter decks and live synced due-word count badge.
* [x] **Task 2.7:** Implement interactive 3D Leitner card flip, non-flipping inline TTS, and optimistic **Again (Box 1)** / **Good (Box + 1)** SRS scheduling (`next_review_at <= now`).

---

## 🎯 [x] CHECKPOINT 3: Decoupled FastAPI Backend + Vite/React SPA Migration
**Goal:** Migrate off Streamlit into a fast, zero-flicker decoupled architecture: lean FastAPI backend on Cloud Run (~1–2s cold starts) + Vite/React/Tailwind SPA on Cloudflare.

* [x] **Task 3.1 (Phase 1 — Backend):** Extract `gemini_service.py`, `tts_service.py`, and `firestore_service.py` into `backend/` with FastAPI `BackgroundTasks`, CORS, and lean `python:3.11-slim` `Dockerfile` (no Streamlit or `firebase-admin`).
* [x] **Task 3.2 (Phase 2 — Frontend & Voice Loop):** Scaffold `frontend/` (`100dvh` mobile shell, `TopNav`, auto-collapsing `HeroBanner`, `ChatFeed`, `MessageBubble`, `MediaRecorder` `VoiceDock`).
* [x] **Task 3.3 (Settings & Theme):** Build slide-over `SettingsDrawer` (Persona, Feedback Rigor, Speech Speed, Auto-play voice, Streak, System Health Check) and `Light / Dark / System` theme persistence.
* [x] **Task 3.4 (Phase 3 — Leitner SRS):** Build `FlashcardView` and 3D `LeitnerCard` wired to `GET /api/flashcards` and optimistic `PATCH /api/flashcards/{word_id}`.
* [x] **Task 3.5 (Phase 4 — Cloud Config & Doc Sync):** Configure Cloudflare Worker (`wrangler.jsonc`, `.env.production`), retire legacy Streamlit files, and synchronize architecture documentation.

---

## 🎯 [ ] CHECKPOINT 4: V1 Feature Polish & Rich Media
**Goal:** Expand persistence, visual media cues, and spoken flashcard drills for daily study and external testers.

* [ ] **Task 4.1:** Implement Firestore persistence for `user_settings/config` (persona, feedback rigor, speech speed, theme, and daily streak tracking).
* [ ] **Task 4.2:** Add one-tap starter deck import endpoint to merge `config.yaml` starter decks directly into the user's Firestore `words/` collection without duplicates.
* [ ] **Task 4.3:** Integrate Pexels API fetching for dynamic thumbnail image backfilling on flashcard backs.
* [ ] **Task 4.4:** Implement spoken "Say the Word" pronunciation challenges in Flashcards using `MediaRecorder` and Gemini evaluation.
* [ ] **Task 4.5:** Save and load historical chat threads in Firestore subcollection `chat_sessions/`.
* [ ] **Task 4.6:** Implement floating "💡 What to say?" hint chip triggered on tap or after 5 seconds of silence.
* [ ] **Task 4.7:** Final mobile browser QA (iOS Safari & Samsung Galaxy Chrome) for PWA home-screen install and touch responsiveness.
