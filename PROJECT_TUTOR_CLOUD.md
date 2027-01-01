# Project Context: Spanish Tutor Cloud Deployment (Cloud Run + Cloudflare)

## Executive Summary
Spanish Tutor AI runs on a decoupled, serverless two-tier cloud architecture designed for ~1–2s backend cold starts, zero-flicker mobile voice interaction, and near-zero idle cost:
1. **Backend API (`backend/`):** Containerized **FastAPI** service on **Google Cloud Run** (Port 8080) authenticating to **Google Cloud Firestore** via native IAM Application Default Credentials (ADC).
2. **Frontend SPA (`frontend/`):** Static **Vite + React + Tailwind** single-page application deployed to **Cloudflare** (`azdrew-spanish-tutor` via `wrangler.jsonc` and `@cloudflare/vite-plugin`).

---

## 1. Backend Deployment — Google Cloud Run (`backend/`)

### Lean Container Design (`backend/Dockerfile`)
Optimized for minimal image size and fast Python startup (no `build-essential`, pre-compiled `.pyc` bytecode, and no heavy UI frameworks):

```dockerfile
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --compile -r requirements.txt

COPY . .

RUN useradd --system --create-home appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8080

ENTRYPOINT ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
```

### Cloud Run Runtime Settings
- **Build Context:** `backend/` (`backend/Dockerfile`, filtered by `backend/.dockerignore` so `.env` and `firebase-key.json` are never baked into the image).
- **Environment Variables:**
  - `GEMINI_API_KEY`: Google GenAI API key.
  - `GOOGLE_CLOUD_PROJECT`: `spanish-tutor-e7616` (used automatically by `google-cloud-firestore` ADC).
  - `ALLOWED_ORIGINS`: Comma-separated CORS origins (defaults to `http://localhost:5173,https://spanish-tutor.andrewsandstrom.com`).
- **CPU Lifecycle Safety:** Vocabulary `[SAVE: spanish | english]` writes execute inside FastAPI `BackgroundTasks` rather than daemon threads so Cloud Run keeps CPU allocated until Firestore upserts complete, while still scaling to zero (`--min-instances 0`) when idle.
- **Health Probe:** `GET /api/health` -> `{"status": "ok"}`.

---

## 2. Frontend Deployment — Cloudflare (`frontend/`)

### Configuration (`frontend/wrangler.jsonc` & `.env.production`)
- **Worker Name:** `azdrew-spanish-tutor`
- **Assets Directory:** `./dist` with `"not_found_handling": "single-page-application"`
- **Production Backend URL (`frontend/.env.production`):**
  ```ini
  VITE_API_BASE_URL=https://spanish-tutor-417870616153.us-central1.run.app
  ```
- **Build & Deploy Commands (`frontend/package.json`):**
  - Build: `npm run build` (`tsc -b && vite build`)
  - Preview locally in Wrangler: `npm run preview`
  - Deploy: `npm run deploy` (`npm run build && wrangler deploy`)
