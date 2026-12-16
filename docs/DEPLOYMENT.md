# PathPilot AI — Deployment Guide

## 1. Environment Variables
Copy `.env.example` to `.env` before deploying and set production values:
- `APP_ENV=production` and `DEBUG=false`
- `JWT_SECRET_KEY`: Strong random secret (`python -c "import secrets; print(secrets.token_urlsafe(32))"`)
- `DATABASE_URL`: PostgreSQL 16 connection string (`postgresql+psycopg://user:password@host:5432/pathpilot_db`)
- `AUTO_CREATE_TABLES=false` (so Alembic manages production migrations)
- `GEMINI_API_KEY`: Google Gemini API key from Google AI Studio
- `CORS_ORIGINS`: Comma-separated allowed frontend origins

## 2. Docker Compose (PostgreSQL + Backend + Nginx Frontend)
```bash
cp .env.example .env
docker compose up --build -d
```
- **Postgres 16:** Healthchecked via `pg_isready`, persisted in `postgres_data` volume.
- **Backend:** Multi-stage CPU-PyTorch build running as non-root `appuser`, executes `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000`, persists uploads & ChromaDB in `backend_data` volume.
- **Frontend:** Multi-stage Vite build served by Nginx on port `3000` (proxies `/api/` to `backend:8000`).

## 3. Cloud Hosting on Render (`render.yaml` Blueprint)
PathPilot AI deploys on **Render** using the Blueprint specification in `render.yaml`:

- **Frontend (Render Static Site):**
  - Root Directory: `frontend`
  - Build Command: `npm ci && npm run build`
  - Publish Directory: `dist`
  - Rewrite Rule: `/*` -> `/index.html` (supports client-side React Router paths)
  - Environment Variable: `VITE_API_URL=https://pathpilot-ai-backend-mma2.onrender.com/api`
  - Live URL: `https://pathpilot-ai-app.onrender.com`
- **Backend (Render Web Service + Managed PostgreSQL):**
  - Dockerfile: `backend/Dockerfile` (runs `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}` as non-root `appuser`)
  - Health Check Path: `/api/health`
  - Environment Variables: `APP_ENV=production`, `DEBUG=false`, `AUTO_CREATE_TABLES=false`, `JWT_SECRET_KEY`, `DATABASE_URL` (auto-normalized to `postgresql+psycopg://`), `CORS_ORIGINS=https://pathpilot-ai-app.onrender.com`, `GEMINI_API_KEY`, `CHROMA_PERSIST_DIR=/app/data/chroma_db`, `UPLOAD_DIR=/app/data/uploads`
  - Live API & Health Check: `https://pathpilot-ai-backend-mma2.onrender.com/api/health`
