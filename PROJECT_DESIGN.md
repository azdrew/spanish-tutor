# SPANISH TUTOR APP: RECONCILED ARCHITECTURE & UI BLUEPRINT (`PROJECT_DESIGN.md`)

## 1. Project Overview & Target Audience

* **Goal:** A responsive, adaptive single-file Streamlit web application (`tutor.py`) providing real-time, interactive Spanish conversation practice and Spaced Repetition System (SRS) flashcards.
* **Target Level & Dialect:** Advanced beginner (Duolingo A2 equivalent) focused on Latin American Spanish for movies and real-world travel/conversations.
* **Deployment & Viewports:** Hosted locally on macOS (VS Code) or Google Cloud Run (containerized via `Dockerfile`); viewed adaptively across desktop and Samsung Galaxy mobile web browsers.

---

## 2. Praktika-Inspired Design System & UI Architecture

### UI Theme & Mobile Adaptation Rules

* **Color Palette & Styling:** Clean light-mode cards, violet/purple primary action accents (`#7C3AED` or `#6D28D9`), full-width touch targets (`use_container_width=True`), and friendly avatar thumbnails.
* **Sidebar Offloading:** Secondary settings (Speech Speed, Feedback Rigor, Streaks, Starter Decks) reside in `st.sidebar`, collapsing into a mobile hamburger menu to maintain a focused main viewport.
* **Dual View Navigation:** Seamless toggle between **💬 Conversación** and **🎴 Flashcards** via both top segmented control (`st.segmented_control`) and the sidebar navigation radio.

---

### UI Breakdown: Header, Sidebar, & Navigation

#### Header & Dynamic Status Bar (Praktika Style)

* **Top Segmented Navigation:** Pinned right below header, providing quick switching between Conversation and Flashcards.
* **Dynamic Header Auto-Collapse:**
  * **Onboarding State (<2 user turns):** Full 16:9 hero banner (`assets/gabby-banner.jpg` or `assets/mateo-banner.jpg`) right at the top with warm tutor intro.
  * **Active Conversation State (>=2 user turns):** Hero image smoothly unmounts and is replaced with a slim, single-row status bar (42px avatar + *Gabby · A2 Práctica Diaria*) to reclaim maximum vertical feed height on mobile.

#### Sidebar: Persona & Lesson Settings

* **Navigation Mirror:** Radio selector allowing view mode switching from the sidebar.
* **Persona Grid / Switcher:** Dropdown/selector between **Gabriella "Gabby"** (Default, warm female voice: `es-MX-DaliaNeural`) and **Mateo** (Secondary, patient male voice: `es-MX-JorgeNeural`). Displays avatar image and quick style badge.
* **Lesson Settings Controls:**
  * **Speech Speed:** Radio buttons (`0.8x`, `1.0x`, `1.2x`), mapped directly to Edge TTS rate modifiers (`-15%`, `+0%`, `+15%`).
  * **Tutor Feedback Style (Rigor):** Radio buttons mapping directly to system instructions:
    * **Soft:** Minimal corrections, focuses on flow and encouragement.
    * **Balanced (Default):** Corrects major errors and vocabulary blockers inline.
    * **Strict:** Corrects all grammar, preposition usage (*por* vs. *para*), and pronunciation errors (*r* vs. *rr*).
* **User Dashboard & Progress Metrics:** Displays current streak counter (e.g., 🔥 *9 Days*), active study plan level (*Spanish A2*), and current assigned tutor.

---

## 3. Main Interface Architecture (`tutor.py`)

```text
 ========================================================================
[ st.set_page_config(layout="centered") ]        [ ⚙️ Sidebar / Settings ]
========================================================================

+----------------------------------------------------------------------+
|            [ 💬 Conversación ]    [ 🎴 Flashcards ]                  |
|                   (st.segmented_control Top Nav)                     |
+----------------------------------------------------------------------+
|                         DYNAMIC TOP BANNER                           |
|                                                                      |
|  STATE A: (user_turns < 2) -> Initial Onboarding                     |
|  +----------------------------------------------------------------+  |
|  | [ 🖼️ 16:9 Tutor Banner Image: assets/gabby-banner.jpg ]        |  |
|  | **Gabby — Tu Tutora de Español**                               |  |
|  | Warm & encouraging Latin American Spanish practice.            |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  STATE B: (user_turns >= 2) -> Auto-Collapsed Slim Status Bar        |
|  +----------------------------------------------------------------+  |
|  | [ 👤 42px Avatar ]  **Gabby** · *A2 Práctica Diaria*           |  |
|  +----------------------------------------------------------------+  |
+----------------------------------------------------------------------+
|--------------------------- st.divider() -----------------------------|
+----------------------------------------------------------------------+
|                CONVERSATIONAL CHAT FEED (st.chat_message)            |
|                                                                      |
|   +-------------------------------------------------------------+    |
|   | 👤 User Speech Bubble (Right-aligned violet #7C3AED)        |    |
|   | "Hola Gabby, ¿cómo estás hoy? Quiero practicar español."     |    |
|   | [ 🔊 Replay My Voice ]                                      |    |
|   +-------------------------------------------------------------+    |
|                                                                      |
|   +-------------------------------------------------------------+    |
|   | 👩‍🏫 Gabby Speech Bubble (Left-aligned soft gray #F3F4F6)      |    |
|   | "¡Hola! Estoy muy bien. ¿Qué hiciste esta mañana?"          |    |
|   | [ 🔊 Escuchar ]   [ 文A Traducir ]                           |    |
|   +-------------------------------------------------------------+    |
|                                                                      |
|   (While generating response: centered typing pulse [ • • • ])       |
|                                                                      |
+----------------------------------------------------------------------+
|                                                                      |
|               PRAKTIKA VOICE-FIRST FLOATING CONTROLS                 |
|                                                                      |
|  +-------------------+       +--------------------+                  |
|  | [ + ] Toggle Text |       |  ( 🎙️ ) Push-To-Talk|                  |
|  +-------------------+       +--------------------+                  |
|  (Fixed Bottom-Left)         (Fixed Bottom-Center)                   |
|                                                                      |
+----------------------------------------------------------------------+
```

### View 1: 💬 Conversación (Conversation & Audio) — Praktika-Inspired Voice-First

* **Avatar & Auto-Collapsing Header:** Top 16:9 banner preview of selected tutor (Gabby/Mateo) for onboarding (<2 user turns), automatically collapsing into a slim, space-efficient status bar (avatar thumbnail + level badge) on turn 2+ to maximize chat viewport.
* **Chat Feed & Asymmetric Bubbles:** Chat history rendered via custom CSS-enhanced `st.chat_message`:
  * **Gabby/Mateo (Assistant):** Left-aligned soft gray card (`#F3F4F6`).
  * **Student (User):** Right-aligned modern violet card (`#7C3AED`) with white text and an inline speaker icon inside the bubble to replay user recordings without large HTML5 audio players.
* **Centered Typing Indicator:** Animated 3-dot pulse (`•••`) centered horizontally and vertically within the tutor's chat bubble during response formulation.
* **Inline Response Action Row:** Underneath tutor replies:
  * 🔊 **Play Audio:** Plays spoken audio via high-fidelity neural voice (`edge-tts`).
  * 文A **Translate:** Toggles English translation card.
* **Bottom Floating Action Bar:**
  * **Push-to-Talk Button:** Fixed circular 76px microphone button centered at the bottom of the viewport (`position: fixed; bottom: 20px; left: 50%`), stripped of bounding boxes and labels for pure one-tap voice interaction.
  * **Left `+` Button:** Fixed at bottom left (`bottom: 28px`), toggling a dismissible text input field (`st.chat_input`) for typing mode.
  * **Viewport Clearance:** `9.5rem` bottom padding on the main block container to eliminate overlapping on mobile browsers and virtual keyboards.
* **Asynchronous Vocabulary Logging:** Model emits `[SAVE: spanish_word | english_translation]` tags; background daemon thread (`threading.Thread`) saves cards to Firestore asynchronously without freezing the chat UI.

### View 2: 🎴 Flashcard Deck (Leitner SRS & Spoken Challenges)

* **View Switching:** Accessible via top segmented control or sidebar navigation.
* **Starter Decks Overview:** Expanders detailing available preset decks from `config.yaml` (*Numbers 1–10*, *Days & Months*, *Body Parts*).
* **Leitner Progress Metric:** Visual indicator of words synced with Cloud Firestore.
* **Upcoming Checkpoint 2 Roadmap:** Full SRS filtering (`next_review <= today`), response controls ([✅ Got It], [❌ Wrong], [🤷 Pass]), Pexels thumbnail fetching, and "Say the Word" spoken challenges evaluated by Gemini.

---

## 4. Technical Stack & Dependencies

| Component | Technology / Library | Purpose |
| --- | --- | --- |
| **Language & UI Framework** | Python 3.x, Streamlit (`tutor.py`) | Single-file responsive Praktika-inspired web app. |
| **LLM Engine & SDK** | `google-genai` (`gemini-flash-lite-latest`, fallbacks: `gemini-3.5-flash-lite`, `gemini-3.8-flash`) | Fast, structured JSON multimodal audio transcription and conversational responses. |
| **Voice Engine (TTS)** | Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural` / `es-MX-JorgeNeural`) | 100% free, unlimited high-fidelity Latin American Spanish neural speech with speed pacing. |
| **Fallback Speech Engine** | Google Translate TTS (`translate_tts`) | Zero-latency (0.3s) failsafe voice generation with infinite quota. |
| **Database & Cloud State** | Firebase Cloud Firestore (`google-cloud-firestore`) | Asynchronous background persistence for `words/`, `chat_sessions/`, and `user_settings/`. |
| **Configuration & Logging** | `pydantic-settings`, `pyyaml`, `loguru` | Type-safe configuration management and structured logging. |
| **Media API** | Pexels REST API | Dynamic image fetching for flashcard visual cues (Checkpoint 2). |
| **Secrets Management** | `get_secret` with `os.getenv`, `firebase-key.json`, and `st.secrets` | Resilient secrets resolution for local dev, Streamlit Cloud, and Cloud Run. |
| **Container & Deployment** | Docker (`Dockerfile`), Google Cloud Run | Serverless container deployment with native IAM credentials. |

---

## 5. Database Schema (Firebase Firestore)

* **Base Reference:** `users/default_user/`
* **Subcollection 1:** `words/` *(Document ID = Spanish Word)*
  * **Fields:** `english` (string), `box` (int 1–5), `last_reviewed` (date string), `next_review` (date string), `image_url` (string/null).
* **Subcollection 2:** `chat_sessions/` *(Document ID = Timestamp ID)*
  * **Fields:** `timestamp` (string), `title` (string), `messages` (array of objects).
* **Subcollection 3:** `user_settings/` *(Document ID = config)*
  * **Fields:** `tutor_persona` (string), `feedback_style` (string), `speech_speed` (string), `streak_days` (int).

---

## 6. Directory Structure

```text
spanish-tutor/
├── .env                  # Secrets: GEMINI_API_KEY, PEXELS_API_KEY (ignored by Git)
├── .gcloudignore         # Excludes non-runtime files from Cloud Run builds
├── .gitignore            # Ignores .env, firebase-key.json, .streamlit/secrets.toml, etc.
├── .streamlit/           # Local Streamlit config
├── config.yaml           # Non-sensitive app settings, persona prompts & preset starter decks
├── credentials.json      # Client credentials (ignored)
├── Dockerfile            # Cloud Run container deployment specification
├── firebase-key.json     # Firebase Service Account Credentials (ignored by Git)
├── CLOUD_MIGRATION.md    # Cloud Run secrets & migration documentation
├── PROJECT_CONTEXT.md    # Master architecture and technical context
├── PROJECT_DESIGN.md     # Reconciled Praktika-inspired UI blueprint & specifications
├── PROJECT_TUTOR_CLOUD.md# Cloud Run architecture & deployment specification
├── requirements.txt      # Python dependencies
├── tutor.py              # Single-file Streamlit application entry point
├── assets/               # Avatar & banner images (gabby.jpg, mateo.jpg, gabby-banner.jpg, mateo-banner.jpg)
└── docs/                 # Developer Documentation Hub
    ├── firebase_schema.md # Firestore subcollection specifications
    ├── snippets_catalog.md# UI / Markdown reference snippets
    └── sprint_backlog.md # Checkpoint task tracking & roadmap
```
