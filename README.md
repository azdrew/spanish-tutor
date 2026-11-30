# 🇪🇸 Spanish Tutor App

An interactive, AI-powered Spanish language tutor and spaced-repetition flashcard web application built with Python and Streamlit. The app is designed to help advanced beginners (focusing on Latin American Spanish) practice natural conversation for real-world scenarios, television, and film.

---

## 📸 Overview & Architecture

The project features a single-file, responsive Streamlit dashboard (`tutor.py`) that unifies real-time conversational roleplay with an interactive vocabulary flashcard deck.

```text
            +---------------------------------+
            | Streamlit Web UI (`tutor.py`)   |
            +---------------------------------+
             /                               \
Tab 1: 💬 Conversación                  Tab 2: 🎴 Flashcards
---------------------                   --------------------
* Push-to-Talk Voice (`st.audio_input`) * Leitner Box SRS Preview
* Gemini Flash-Lite Multimodal API      * Pre-made Starter Decks
* Edge Neural TTS (`edge-tts`)          * "Say the Word" Audio Quiz
* Asynchronous Firestore Auto-Save      * Pexels Thumbnail Fetching
\                               /
+-------------------------------+
|   Firebase Cloud Firestore    |
+-------------------------------+
```

## 🚀 Key Features

* **Interactive Audio Tutor ("Gabby" & "Mateo"):** Speak directly to the app using push-to-talk native audio recording (`st.audio_input`). Default tutor persona Gabriella ("Gabby") responds in conversational Spanish while providing gentle English corrections for major grammatical or structural errors.
* **Dual-View Navigation:** Switch seamlessly between **💬 Conversación** and **🎴 Flashcards** via the top segmented control (`st.segmented_control`) or sidebar navigation.
* **High-Fidelity Neural Speech:** Powered by Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural` for Gabby and `es-MX-JorgeNeural` for Mateo) with speed pacing (0.8x, 1.0x, 1.2x) and automatic Google Translate TTS fallback.
* **Automated Vocabulary Logging:** During conversations, when key vocabulary or conjugations are missed or used in "Spanglish," Gemini appends background `[SAVE: word]` tags. The app strips these tags from display and automatically adds the word to your active review deck in Cloud Firestore asynchronously.
* **Leitner Box Spaced Repetition (SRS):** Flashcards track progress through Boxes 1–5. Items move up or down in interval scheduling based on user review performance.
* **Dynamic Media Lookup:** Automatically fetches thumbnail images for vocabulary cards via the Pexels API and caches the image URL in Firestore to optimize subsequent views.
* **Pre-Made Starter Decks:** Easily merge starter topics (e.g., *Numbers 1–10*, *Days & Months*, *Body Parts*) into your main vocabulary database without overwriting existing progress.

## 🛠️ Tech Stack & Dependencies

* **Language & UI:** Python 3.x, [Streamlit](https://streamlit.io/) (`tutor.py`)
* **LLM Engine & SDK:** `google-genai` (utilizing `gemini-flash-lite-latest` as primary, with `gemini-3.5-flash-lite` and `gemini-3.8-flash` fallbacks)
* **Speech Engine (TTS):** Microsoft Edge Neural TTS (`edge-tts`) with Google Translate fallback
* **Database:** Firebase Cloud Firestore (`google-cloud-firestore`, `firebase-admin`)
* **Configuration & Logging:** `pydantic`, `pydantic-settings`, `pyyaml`, `loguru`
* **External APIs:** Pexels API (for thumbnail fetching)
* **Deployment Target:** Google Cloud Run (containerized via `Dockerfile`) or Streamlit Community Cloud
