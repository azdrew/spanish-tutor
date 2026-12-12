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

**Tasks:**
* [x] **Task 1.6.1:** Add turn-counter state logic in `tutor.py` to auto-collapse the hero banner after 2 user turns.
* [x] **Task 1.6.2:** Swap user raw audio players for transcribed speech text bubbles in `st.chat_message("user")` with inline audio replay.
* [x] **Task 1.6.3:** Implement `show_text_input` toggle state in bottom bar (`st.audio_input` default + `+` toggle button with auto-dismiss).
* [x] **Task 1.6.4:** Update Gemini generation prompt to return structured JSON containing both `transcription` and `reply`.
* [x] **Task 1.6.5:** Vertically and horizontally center 3-dot typing pulse animation inside tutor chat bubble without nested borders.
* [x] **Task 1.6.6:** Move Firestore vocabulary saving to asynchronous daemon threads (`threading.Thread`) to eliminate multi-turn UI rendering freezes.
* [x] **Task 1.6.7:** Replace quota-limited Gemini TTS with Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural`), adding Google Translate TTS fallback for unlimited high-fidelity speech.
* [x] **Task 1.6.8:** Pin circular Push-to-Talk button to viewport bottom center with `9.5rem` viewport clearance to prevent mobile keyboard overlapping.
* [x] **Task 1.6.9:** Change UI screen labels, tooltips, and status messages from Spanish to English for beginners.
--- 

## 🎯 [x] CHECKPOINT 1.7: Containerize & Deploy to Google Cloud Run
**Goal:** Containerize the application and support Cloud Run's serverless environment with IAM Application Default Credentials.

* [x] **Task 1.7.1:** Update secrets handling (`get_secret` with `os.getenv` priority, safe `try/except` around `st.secrets`, and Cloud Run native ADC Firestore initialization).
* [x] **Task 1.7.2:** Container pipeline and deployment configuration (`Dockerfile` and `.gcloudignore` optimized for Cloud Run on port 8080).

---

## 🎯 [ ] CHECKPOINT 2: The MVP (Conversations & Flashcard Foundation)
**Goal:** Deliver the core value proposition—talking to Gabby and saving words to a spaced repetition deck—using the Praktika-inspired layout.

* [x] **Task 2.1:** Create `config.yaml` to store `personas` (Gabby/Mateo) and `preset_decks` starter datasets.
* [x] **Task 2.2:** Build View 1 ("💬 Conversación") with the compact 16:9 tutor banner (`st.columns`), avatar chat feed, and `st.audio_input` push-to-talk widget.
* [x] **Task 2.3:** Integrate `google-genai` with `gemini-flash-lite-latest` and `gemini-3.5-flash-lite` to process raw audio bytes/text and return conversational Spanish responses.
* [x] **Task 2.4:** Implement automated vocabulary capture: parse `[SAVE: spanish_word]` tags via regex and asynchronously upsert to Firestore `words/` subcollection.
* [x] **Task 2.5:** Add inline spoken tutor TTS audio playback (🔊 Escuchar) and translation toggle (文A Traducir) to chat bubbles.
* [x] **Task 2.6:** Build View 2 ("🎴 Flashcards") navigation via `st.segmented_control` & sidebar radio, showing starter decks and synced word count metrics.
* [ ] **Task 2.7:** Implement interactive Leitner card flip and response controls ([✅ Got It], [❌ Wrong], [🤷 Pass]) with `next_review <= today` scheduling.

---

## 🎯 [ ] CHECKPOINT 3: V1 Finished and Published
**Goal:** Polish the app into a fully-featured, cross-device experience ready for daily use and external testers.

* [ ] **Task 3.1:** Build offloaded `st.sidebar` controls for Persona Selection (Gabby/Mateo), Speech Speed, Feedback Rigor (Soft/Balanced/Strict), and Streak metrics.
* [ ] **Task 3.2:** Implement Firestore persistence for `user_settings/config` (persona, feedback rigor, speech speed, streak days).
* [ ] **Task 3.3:** Implement `import_preset_deck()` function to load starter decks from `config.yaml` into Firestore without duplicates.
* [ ] **Task 3.4:** Integrate Pexels API fetching for dynamic thumbnail image backfilling on missing flashcard images.
* [ ] **Task 3.5:** Implement Spoken "Say the Word" audio challenges in Tab 2 using `st.audio_input` and Gemini evaluation.
* [ ] **Task 3.6:** Save and load historical chat threads in Firestore subcollection `chat_sessions/`.
* [ ] **Task 3.7:** Implement floating "💡 What to say?" hint chip with 5-second silence trigger.
* [ ] **Task 3.8:** Final QA on Samsung Galaxy mobile browser to ensure full touch responsiveness and layout scaling.
