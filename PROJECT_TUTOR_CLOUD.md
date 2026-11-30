# Project Context: Spanish Tutor App Cloud Run Deployment

## Executive Summary
This document isolates the cloud deployment context for the conversational, Python-based Spanish Tutor Web Application. The application is containerized and hosted on Google Cloud Run as a serverless micro-service connecting to Firebase Cloud Firestore.

## Device & Environment Settings
- **Hardware:** MacBook Pro (Intel-based, 13-inch, 2020)
- **Local Workspace:** VS Code / AntiGravity IDE
- **Current Runtime Environment:** Google Cloud Run & local Streamlit development
- **Target Infrastructure:** Google Cloud Run (Containerized Docker micro-service)
- **Target Database:** Google Cloud Firestore (leveraging Application Default Credentials - ADC)

## Application Architecture & Workflow
1. **User Frontend:** Streamlit web interface (`tutor.py`) presenting a Praktika voice-first conversational tutor.
2. **AI Dialect Optimization:** Deep interaction loop leveraging the `google-genai` SDK (`gemini-flash-lite-latest` primary, with `gemini-3.5-flash-lite` and `gemini-3.8-flash` resilient fallbacks) configured for Latin American Spanish.
3. **Voice Engineering Pipeline:** Text-to-speech output powered by Microsoft Edge Neural TTS (`edge-tts` — `es-MX-DaliaNeural` for Gabby, `es-MX-JorgeNeural` for Mateo) with speed pacing (0.8x, 1.0x, 1.2x) and instant Google Translate TTS fallback.
4. **Data Management Sync:** Cloud Firestore for asynchronous persistence of vocabulary word banks (`words/`), session logs (`chat_sessions/`), and user configuration (`user_settings/`).

## Build Configurations Managed via IDE

### requirements.txt Target Dependencies
```text
streamlit
google-genai
google-cloud-firestore
firebase-admin
loguru
pydantic
pydantic-settings
pyyaml
python-dotenv
requests
edge-tts
```

### Dockerfile Blueprint (Optimized for Cold Starts & Cloud Run)
```dockerfile
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

ENTRYPOINT ["streamlit", "run", "tutor.py", "--server.port=8080", "--server.address=0.0.0.0", "--server.enableCORS=false", "--server.headless=true"]
```

### Continuous Deployment Pipeline
Managed via a Git-triggered Cloud Build framework pushing directly to Artifact Registry and Cloud Run, scaling to zero instances when idle (`--min-instances 0`) to maintain a strict free-tier/cost-effective footprint.
