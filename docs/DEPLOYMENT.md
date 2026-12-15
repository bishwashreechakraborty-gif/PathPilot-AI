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

## 3. Cloud Hosting (Vercel Frontend + Container Backend)
- **Frontend (Vercel):** Root directory `frontend/`, build command `npm run build`, output directory `dist/`, SPA rewrite rules in `frontend/vercel.json`, set `VITE_API_URL=https://your-backend-domain.com/api`.
- **Backend (Render / Railway / Fly.io):** Deploy `backend/Dockerfile` with managed PostgreSQL, persistent volume mounted at `/app/data`, and production environment variables configured.
