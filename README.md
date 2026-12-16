# PathPilot AI

**An Intelligent AI-Powered Personalized Learning & Career Readiness Platform**

[![Backend FastAPI](https://img.shields.io/badge/Backend-FastAPI_0.115+-244B3B?style=flat-square)](https://fastapi.tiangolo.com/)
[![Frontend React](https://img.shields.io/badge/Frontend-React_18_+_TypeScript-244B3B?style=flat-square)](https://react.dev/)
[![AI LangGraph + Gemini](https://img.shields.io/badge/AI-LangGraph_+_Gemini-78917B?style=flat-square)](https://langchain-ai.github.io/langgraph/)
[![Database PostgreSQL + ChromaDB](https://img.shields.io/badge/Data-PostgreSQL_16_+_ChromaDB-78917B?style=flat-square)](https://www.postgresql.org/)
[![Hosted on Render](https://img.shields.io/badge/Hosted_on-Render-244B3B?style=flat-square)](https://pathpilot-ai-app.onrender.com)
[![License MIT](https://img.shields.io/badge/License-MIT-D8CBB5?style=flat-square)](LICENSE)

PathPilot AI helps Computer Science and engineering students turn scattered lecture PDFs, self-assessments, coding repositories, and career goals into a structured, measurable preparation plan. Instead of offering an ungrounded chatbot, the platform combines grounded Retrieval-Augmented Generation (RAG), deterministic Machine Learning skill-gap scoring, a LangGraph multi-agent orchestrator, a NetworkX skill knowledge graph, and real-time portfolio and resume analysis inside a responsive SaaS web application.

---

## Table of Contents
1. [Live Application](#live-application)
2. [Problem Statement & Objectives](#problem-statement--objectives)
3. [Implemented Features](#implemented-features)
4. [Visual Design & Theme System](#visual-design--theme-system)
5. [Screenshots & Demo](#screenshots--demo)
6. [Technology Stack](#technology-stack)
7. [System Architecture & AI/ML Details](#system-architecture--aiml-details)
8. [Database & API Overview](#database--api-overview)
9. [Project Structure](#project-structure)
10. [Installation & Local Development](#installation--local-development)
11. [Environment Variables](#environment-variables)
12. [Render Deployment](#render-deployment)
13. [Testing & ML Evaluation](#testing--ml-evaluation)
14. [Limitations & Future Roadmap](#limitations--future-roadmap)
15. [Additional Documentation & Contributors](#additional-documentation--contributors)
16. [License](#license)

---

## Live Application

PathPilot AI is deployed as two separate services on Render: a static React Single Page Application and a FastAPI REST API web service.

| Service | Render Deployment | Live URL |
| :--- | :--- | :--- |
| **Frontend Application** | Render Static Site (`frontend/`) | [https://pathpilot-ai-app.onrender.com](https://pathpilot-ai-app.onrender.com) |
| **Backend API Service** | Render Web Service (`backend/`) | [https://pathpilot-ai-backend-mma2.onrender.com](https://pathpilot-ai-backend-mma2.onrender.com) |
| **API Health Check** | Live DB & LLM Status (`GET /api/health`) | [https://pathpilot-ai-backend-mma2.onrender.com/api/health](https://pathpilot-ai-backend-mma2.onrender.com/api/health) |
| **API Documentation** | Live FastAPI OpenAPI Docs | [Swagger UI](https://pathpilot-ai-backend-mma2.onrender.com/docs) · [ReDoc](https://pathpilot-ai-backend-mma2.onrender.com/redoc) |

> **Note:** On Render free-tier instances, the backend service may take 30–60 seconds to wake after periods of inactivity. Querying `/api/health` confirms PostgreSQL connectivity and active LLM configuration (`gemini_live` or `local_fallback`).

---

## Problem Statement & Objectives

### Target Audience
- Undergraduate Computer Science and engineering students.
- Candidates preparing for software engineering, backend, frontend, data science, AI/ML, and cybersecurity internships or placements.
- Academic mentors and technical reviewers evaluating applied full-stack AI/ML engineering.

### Problems Solved
- **Scattered study materials:** Students upload course PDFs into a per-student isolated ChromaDB vector store and ask grounded questions with filename and page citations.
- **Unclear career readiness:** Students see exact skill gaps against 7 seeded engineering roles, composite readiness across 4 evidence pillars, and ATS resume keyword alignment against real job descriptions.
- **Static checklists:** Roadmaps, weekly adaptive study planners, and recommendations automatically recalculate when quiz scores or topic completions change.
- **Unverified AI claims:** Deterministic math (quiz grading, cosine similarity, ATS coverage, readiness weights) runs strictly in Python services while LLM reasoning is bounded to synthesis, MCQ authoring, resume tips, and rubric coaching.

### Core Objectives
1. Isolate every student's PDFs, embeddings, quizzes, interviews, and roadmaps behind JWT authentication and object-level ownership guards.
2. Pair Gemini LLM reasoning cleanly with deterministic local fallback logic so evaluation and development run reliably with or without external API keys.
3. Unify learning telemetry, GitHub repository audits, ATS resume matching, and job tracking under a single explainable placement-readiness model.

---

## Implemented Features

All features listed below are implemented in `backend/app/` and `frontend/src/` and verified against the codebase.

### Core Learning & Assessment Platform
| Module | What It Does | Practical Student Benefit |
| :--- | :--- | :--- |
| **Authentication & Profiles** | Registration, login, bcrypt password hashing, HS256 JWT tokens, protected routes, degree/semester tracking, and weekly study preferences (`/register`, `/login`, `/onboarding`, `/settings`). | Isolates each student's documents, conversations, quiz scores, roadmaps, and career targets. |
| **AI Document Intelligence** | Validates `.pdf` uploads (`<= 15 MB`, `%PDF-` magic bytes), extracts text page-by-page with PyMuPDF, chunks text with overlap, generates Sentence Transformer embeddings, stores vectors in ChromaDB, previews extracted chunks, and deletes files cleanly (`/documents`). | Turns lecture notes and textbooks into searchable, inspectable study collections with strict per-user access control. |
| **RAG Academic Assistant** | Embeds student questions, performs per-user similarity search over uploaded PDFs, filters by relevance threshold, wraps context inside untrusted-document delimiters, returns filename/page citations + retrieval debug info, and persists multi-turn conversations (`/assistant`). | Answers academic questions grounded in a student's own notes and abstains explicitly when context is insufficient. |
| **Multi-Agent AI Assistant** | LangGraph `StateGraph` with a Coordinator + 5 specialized agents (`Academic Tutor`, `Skill Analysis`, `Career Planning`, `Quiz Agent`, `Progress Monitoring`), execution traces, bounded retries, and persistent DB conversation history (`/assistant`). | Routes complex requests across tutoring, career strategy, diagnostics, and progress coaching without unrestricted DB access. |
| **Adaptive AI Quiz Generator** | Generates 4-option MCQs from uploaded PDFs or any of 21 skills (`beginner`/`intermediate`/`advanced`), hides answer keys before submission, prevents duplicate submissions (`409 Conflict`), grades deterministically, updates skill proficiency, and tracks history (`/quizzes`). | Turns passive reading into calibrated skill measurement with topic-wise explanations. |
| **ML Skill-Gap & Career Matcher** | Computes `Skill Gap = max(0, Target - Current)`, prioritizes gaps by importance and core weights, and ranks 7 CSE career profiles using Scikit-learn `cosine_similarity`; includes an exploratory K-Means guard requiring `>= 10` real assessed profiles (`/skill-gap`, `/careers`). | Reveals exact technical deficiencies and quantifies similarity to target engineering roles. |
| **Personalized Recommendations** | Topologically sorts prerequisites, aligns learning resources to student `learning_style` and difficulty, generates plain-English explanations, and syncs completion bidirectionally with roadmap topics (`/recommendations`). | Tells students what to learn next, why it matters, and which prerequisites come first. |
| **Dynamic Learning Roadmap & Analytics** | Builds week-by-week roadmaps respecting weekly study hours, tracks completion without overwriting completed skills on regeneration, renders Recharts analytics from stored DB records, and exports ReportLab PDF reports (`/roadmap`, `/analytics`). | Keeps weekly preparation structured and generates shareable Progress, Skills, and Roadmap PDFs. |

### Advanced Career Readiness & Intelligence Modules
| Module | What It Does | Practical Student Benefit |
| :--- | :--- | :--- |
| **Career Readiness Intelligence** | Computes a weighted composite score across 4 pillars (`40%` Skills, `25%` Quiz Aptitude, `20%` Projects/ATS, `15%` Mock Interviews) with evidence logs and flagged weaknesses (`/readiness`). | Surfaces exactly which evidence pillar is holding back placement readiness. |
| **AI Resume Analyzer** | Parses uploaded PDF resumes via PyMuPDF (`<= 10 MB`), extracts detected sections/skills, computes ATS keyword coverage against an optional pasted job description, and saves actionable recommendations (`/resume`). | Identifies missing target keywords before applying to internships or full-time roles. |
| **AI Mock Interview Studio** | Generates role-specific `technical`, `hr`, or `mixed` questions with explicit rubrics, scores submitted answers, gives constructive improvement feedback, logs progress, and saves transcripts (`/interviews`). | Lets students rehearse technical explanations and behavioral STAR responses anytime. |
| **GitHub Portfolio Evaluator** | Queries the live GitHub REST API via `httpx` (with optional transient `X-GitHub-Token` header never stored in DB) to inspect public non-fork repos for READMEs, tests, CI workflows, licenses, and languages (`/github`). | Benchmarks real repository engineering hygiene against industry expectations. |
| **Adaptive Learning Planner** | Generates a weekly study/revision/quiz schedule paced to a student's available hours and recent weak quiz topics, with interactive completion toggles (`/planner`). | Translates broad skill gaps into day-by-day actionable study sessions. |
| **Smart Job & Internship Matcher** | Compares student skill proficiency against 5 seeded career benchmark templates plus real job descriptions saved by the student, explains missing skills, and tracks application statuses (`saved`, `applied`, `interviewing`, `offer`, `rejected`) (`/jobs`). | Helps students prioritize realistic postings and manage their application pipeline. |
| **Knowledge Graph** | Constructs a `networkx.DiGraph` linking careers, skills, prerequisites, curated learning resources, and analyzed GitHub repositories, scoring high-leverage skill unlocks by shortest path and downstream centrality (`/knowledge-graph`). | Visualizes how foundational skills unlock advanced career requirements. |
| **Gamification & Achievements** | Tracks daily active streaks, longest streak, deterministic XP points, and unlock status across 8 milestone badges backed by verified DB timestamps (`/achievements`). | Encourages consistent daily study habits using real recorded activity. |
| **Technical Showcase** | Exposes live runtime configuration (LLM mode, embedding dimension, indexed chunks, seeded taxonomy counts), architecture pillars, and ML/RAG benchmark outputs inside the app (`/showcase`). | Gives technical reviewers and recruiters transparent visibility into the platform internals. |

---

## Visual Design & Theme System

PathPilot AI features a custom **Warm Botanical** design system defined through centralized CSS custom properties in [frontend/src/index.css](frontend/src/index.css) and Tailwind tokens in [frontend/tailwind.config.js](frontend/tailwind.config.js), completely avoiding generic blue/cyan AI templates.

- **Warm Botanical Palette:**
  - **Primary Brand Accents:** Deep Forest Green (`#244B3B`), Dark Forest hover (`#19382D`), Muted Sage (`#78917B`), and Soft Sage (`#E3EADF`).
  - **Light Mode (Default):** Warm off-white canvas (`#F7F5EF`), pure white card surfaces (`#FFFFFF`), secondary subtle surfaces (`#EEECE4`), warm stone borders (`#E5E2D8`), and deep charcoal ink (`#292D29` primary, `#74776E` secondary).
  - **Dark Mode (Optional):** Botanical forest charcoal canvas (`#202720`), elevated card surface (`#29332B`), secondary surface (`#313C33`), muted sage buttons (`#78917B` with `#17251C` button text), warm cream typography (`#F3F1E9` primary, `#B7BCAF` secondary), and slate-olive borders (`#414C42`).
  - **Supporting Earth Tones:** Warm Sand (`#D8CBB5`), Muted Terracotta (`#B66E52`), Soft Gold (`#B99A5E`), Botanical Success (`#557C5C`), Warning (`#B88B45`), and Error (`#B45F56`).
- **Theme Switching & Zero-Flicker Persistence:**
  - Managed via [ThemeContext.tsx](frontend/src/context/ThemeContext.tsx) (`pathpilot_theme` in `localStorage`) with a header toggle in [AppShell.tsx](frontend/src/components/AppShell.tsx), theme selector in Settings, and Light mode enforced by default for first-time visitors.
  - An inline pre-paint script in [frontend/index.html](frontend/index.html) applies the `.dark` class before React mounts to prevent theme flash on reload.
- **Typography, Layout & Responsiveness:**
  - Pairs **Inter** UI typography with **JetBrains Mono** for telemetry and code spans.
  - Reusable UI primitives in [ui.tsx](frontend/src/components/ui.tsx) (`PageHeader`, `Badge`, `EmptyState`, `PageSkeleton`) and standardized `.pp-card`, `.pp-btn-primary`, `.pp-btn-secondary`, and `.pp-input` classes adapt across desktop sidebars, mobile drawers, tablets, and laptops.

---

## Screenshots & Demo

Genuine screenshots of the running **Warm Botanical** UI are stored in [`docs/screenshots/`](docs/screenshots/). For a step-by-step live walkthrough, see [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

### Landing & Student Dashboard (Light & Dark Themes)
| View | Capture |
| :--- | :--- |
| **Landing Page (Warm Botanical Light)** | ![Landing Page Light](docs/screenshots/landing-light.png.png) |
| **Landing Capabilities Overview** | ![Landing Capabilities](docs/screenshots/landing-light-1.png.png) |
| **Dashboard (Light Mode — Default)** | ![Dashboard Light](docs/screenshots/dashboard-light.png.png) |
| **Dashboard (Dark Mode)** | ![Dashboard Dark](docs/screenshots/dashboard-dark.png.png) |

### Authentication & Core AI Modules
| View | Capture |
| :--- | :--- |
| **Student Login** | ![Student Login](docs/screenshots/auth-login.png.png) |
| **Student Registration** | ![Student Registration](docs/screenshots/auth-register.png.png) |
| **AI Assistant (RAG Citations & Agents)** | ![AI Assistant RAG](docs/screenshots/ai-assistent-rag.png.png) |
| **ML Skill-Gap Analysis** | ![Skill Gap Analysis](docs/screenshots/skill-gap-analysis.png.png) |
| **Personalized Recommendations** | ![Recommendations](docs/screenshots/recommendations.png.png) |
| **Learning Roadmap** | ![Learning Roadmap](docs/screenshots/learning-roadmap.png.png) |
| **Analytics & PDF Reports** | ![Analytics Reports](docs/screenshots/analytics-reports.png.png) |
| **AI Resume Analyzer (ATS)** | ![AI Resume Analyzer](docs/screenshots/resume.png.png) |

---

## Technology Stack

Every dependency below is verified in [backend/requirements.txt](backend/requirements.txt), [backend/pyproject.toml](backend/pyproject.toml), and [frontend/package.json](frontend/package.json).

- **Frontend:** React 18 (`18.3.1`), TypeScript (`5.6.3`), Vite (`5.4.11`), React Router DOM (`6.28.0`), Tailwind CSS (`3.4.15`), Recharts (`2.13.3`), Lucide React (`0.460.0`).
- **Backend:** Python 3.12, FastAPI (`>=0.115.0`), Uvicorn (`>=0.32.0`), Pydantic v2 (`>=2.9.0`), Pydantic Settings (`>=2.6.0`), SQLAlchemy 2.0 (`>=2.0.36`), Alembic (`>=1.14.0`), `python-multipart`, ReportLab (`>=4.2.5`), `httpx` (`>=0.27.2`).
- **Database:** PostgreSQL 16 (`psycopg[binary] >=3.2.0`) for production & Docker; SQLite for zero-setup local development and automated testing.
- **AI & Machine Learning:** Google Gemini API via `langchain-google-genai` (`>=2.0.0`), LangGraph (`>=0.2.45`), Scikit-learn (`>=1.5.0`), NumPy (`>=1.26.4`), Pandas (`>=2.2.3`), NetworkX (`>=3.3`).
- **RAG & Vector Search:** PyMuPDF (`>=1.24.0`), LangChain Core & Text Splitters (`>=0.3.0`), Sentence Transformers (`all-MiniLM-L6-v2`, `>=3.2.0`), ChromaDB (`>=0.5.20`).
- **Authentication & Security:** PyJWT (`>=2.9.0`, HS256), Bcrypt (`>=4.2.0`), Email Validator (`>=2.2.0`), SlowAPI (`>=0.1.9`) rate limiting, FastAPI CORS middleware, and per-user ownership checks.
- **Testing & Linting:** Pytest (`>=8.3.3`), `pytest-asyncio`, FastAPI `TestClient`, Ruff (`>=0.7.0`), Vitest (`2.1.5`), React Testing Library (`16.0.1`), JSDOM (`25.0.1`).
- **Deployment & Infrastructure:** Render Web Service + Render Static Site, Docker (multi-stage CPU-PyTorch backend & Nginx frontend), Docker Compose, GitHub Actions CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

---

## System Architecture & AI/ML Details

### Request & Data Flow
1. **Frontend to Backend:** The React SPA (`frontend/src/api/client.ts`) sends typed `fetch` requests to `VITE_API_URL` (or `/api` in Vite dev / Nginx proxy), attaching `Authorization: Bearer <jwt>` headers automatically and normalizing errors through `ApiError`.
2. **Authentication Flow:** Registration hashes passwords with Bcrypt, login issues time-limited HS256 JWT tokens, and protected FastAPI dependencies (`get_current_user`) validate signatures and inject the authenticated `User` on every private endpoint.
3. **RAG Document Processing:** Uploaded PDFs are checked for `%PDF-` headers and size caps, extracted per page via PyMuPDF, split into 700-character chunks (120 overlap), embedded via Sentence Transformers (`all-MiniLM-L6-v2` or deterministic 384-d offline hash fallback), and stored in ChromaDB with mandatory `user_id` metadata filters plus `<untrusted_document_context>` prompt wrappers.
4. **AI Agent Orchestration:** `backend/app/agents/orchestrator.py` runs a LangGraph `StateGraph` where a Coordinator classifies intent (Gemini-assisted or deterministic keyword fallback) and routes to Tutor, Skill Analysis, Career Planning, Quiz, or Progress agents while persisting every turn and trace to PostgreSQL/SQLite.
5. **ML Recommendations & Readiness:** `backend/app/ml/` computes deterministic gaps (`max(0, target - current)`), cosine-similarity career rankings, and topologically sorted resource recommendations; `networkx.DiGraph` models prerequisite unlock paths; `readiness_service.py` aggregates Skills (`40%`), Aptitude (`25%`), Portfolio/ATS (`20%`), and Mock Interviews (`15%`).

```mermaid
flowchart LR
    UI["React 18 SPA (Warm Botanical UI + Recharts)"] -->|REST JSON + Bearer JWT| API["FastAPI Gateway + SlowAPI + CORS"]
    API --> SVC["Domain Services (Readiness, Resume ATS, Interviews, Planner, Jobs, Showcase)"]
    API --> DB[("PostgreSQL 16 / SQLite (26 Tables + Alembic)")]
    SVC --> DB
    SVC --> RAG["RAG Pipeline (PyMuPDF -> Splitter -> SentenceTransformers -> ChromaDB)"]
    SVC --> ML["Scikit-learn Skill Gap & Cosine Recommender"]
    SVC --> KG["NetworkX Knowledge Graph"]
    SVC --> LG["LangGraph Coordinator + 5 Specialist Agents"]
    SVC --> GH["GitHub REST API Client (httpx)"]
    RAG --> GEM["Google Gemini API (or Deterministic Fallback)"]
    LG --> GEM
```

---

## Database & API Overview

### Database Configuration
- **Relational Schema (`backend/app/models/` + Alembic):** 26 normalized SQLAlchemy 2.0 tables managed across two migrations (`cdf522d66a01_initial_schema.py` and `e5c6eb1f06fb_advanced_modules.py`), covering users, profiles, careers, skills, documents, conversations/messages, quizzes/attempts, roadmaps, recommendations, resume analyses, mock interviews, GitHub audits, weekly planners, job postings/applications, and achievements.
- **PostgreSQL Driver Normalization:** `Settings.normalize_postgres_driver` automatically converts `postgres://` and `postgresql://` Render connection strings to `postgresql+psycopg://` for SQLAlchemy and Alembic compatibility.
- **Vector Storage:** ChromaDB `PersistentClient` (`pathpilot_documents`) stores chunk embeddings alongside per-user ownership metadata (`user_id`).

### REST API Endpoints (`/api`)
Interactive OpenAPI documentation is live in production via [Swagger UI](https://pathpilot-ai-backend-mma2.onrender.com/docs) and [ReDoc](https://pathpilot-ai-backend-mma2.onrender.com/redoc), available locally at `http://localhost:8000/docs`, and documented in full in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

| Domain | Endpoints | Auth & Protection |
| :--- | :--- | :--- |
| **System & Health** | `GET /api/health` | Public (`SELECT 1` DB check + LLM mode) |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET/PUT /api/profile` | JWT Bearer (`20/min` auth rate limit) |
| **Documents & RAG** | `POST /api/documents/upload`, `GET/DELETE /api/documents/{id}`, `POST /api/chat`, `GET/DELETE /api/conversations` | JWT Bearer + per-user SQL/Chroma isolation |
| **Multi-Agent & Quizzes** | `POST /api/agents/run`, `POST /api/quizzes/generate`, `POST /api/quizzes/{id}/submit`, `GET /api/quizzes/history` | JWT Bearer + `409 Conflict` duplicate guard |
| **Skills, ML & Roadmap** | `GET /api/skills`, `GET /api/skills/gaps`, `GET /api/careers`, `GET/POST /api/recommendations`, `GET/POST/PATCH /api/roadmap` | JWT Bearer |
| **Dashboard & Reports** | `GET /api/dashboard/summary`, `GET /api/dashboard/analytics`, `GET /api/reports/{progress\|skills\|roadmap}` | JWT Bearer (ReportLab PDF stream) |
| **Readiness, Resume & Interviews** | `GET /api/readiness`, `POST/GET/DELETE /api/resumes`, `POST/GET /api/interviews` | JWT Bearer |
| **GitHub, Planner, Jobs, Graph & Showcase** | `POST/GET /api/github/*`, `GET/POST/PATCH /api/planner`, `GET/POST/DELETE /api/jobs`, `GET /api/knowledge-graph`, `GET /api/achievements`, `GET /api/showcase` | JWT Bearer (`X-GitHub-Token` optional header) |

---

## Project Structure

```text
PathPilot AI/
├── .github/workflows/
│   └── ci.yml                          # Ruff lint, Pytest, ML eval, Vitest, Vite build & Docker check
├── backend/
│   ├── alembic/versions/
│   │   ├── cdf522d66a01_initial_schema.py
│   │   └── e5c6eb1f06fb_advanced_modules.py
│   ├── app/
│   │   ├── agents/orchestrator.py      # LangGraph 6-agent workflow
│   │   ├── api/                        # 20 FastAPI routers (auth, docs, chat, quizzes, readiness, etc.)
│   │   ├── core/                       # Config, logging, SlowAPI rate limiter, JWT/bcrypt security
│   │   ├── db/                         # SQLAlchemy base, session, and idempotent seed_database()
│   │   ├── ml/                         # skill_gap.py, recommender.py
│   │   ├── models/                     # 26 SQLAlchemy 2.0 ORM models across 7 modules
│   │   ├── rag/                        # pdf_processor.py, embeddings.py, vector_store.py, rag_service.py
│   │   ├── schemas/                    # Pydantic v2 schemas
│   │   ├── services/                   # 13 domain services (quiz, roadmap, reports, readiness, resume, github, etc.)
│   │   └── main.py                     # FastAPI app factory, CORS, exception handlers & router mounts
│   ├── Dockerfile                      # Multi-stage CPU-PyTorch container running as non-root appuser
│   ├── pyproject.toml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.ts               # Typed REST & Blob download client
│   │   ├── components/                 # AppShell, ConfirmDialog, ErrorBoundary, ProtectedRoute, ui.tsx
│   │   ├── context/                    # AuthContext, ThemeContext (Warm Botanical light/dark), ToastContext
│   │   ├── pages/                      # 23 routed React pages
│   │   ├── test/                       # Vitest + React Testing Library suite
│   │   ├── types/index.ts              # Shared TypeScript interfaces
│   │   ├── App.tsx
│   │   └── index.css                   # Warm Botanical CSS variables & utility classes
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── tailwind.config.js
├── ml/
│   ├── datasets/eval_benchmark.json    # Curated synthetic benchmark dataset
│   └── evaluation/evaluate.py          # Retrieval Precision@K, Recall@K, MRR & Cosine eval script
├── docs/
│   ├── screenshots/                    # Application UI screenshots (light/dark themes & core modules)
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_SCHEMA.md
│   ├── AI_ML_DESIGN.md
│   ├── AGENT_WORKFLOW.md
│   ├── DEPLOYMENT.md
│   ├── SECURITY.md
│   ├── DEMO_SCRIPT.md
│   ├── TECHNICAL_GUIDE.md
│   └── TESTING.md
├── scripts/dev_seed.py                 # Standalone DB initialization & idempotent seeding script
├── tests/                              # 8 Pytest modules + conftest.py
├── render.yaml                         # Render Blueprint (PostgreSQL + Backend Web + Frontend Static Site)
├── docker-compose.yml
├── .env.example
└── LICENSE
```

---

## Installation & Local Development

### Prerequisites
- **Python 3.12** (recommended; supports `>=3.11`)
- **Node.js 20+** and **npm**
- **Docker Desktop** (optional, for containerized PostgreSQL + Nginx deployment)

### 1. Environment Configuration
From the repository root in Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` to set your `JWT_SECRET_KEY` and optionally your `GEMINI_API_KEY`. When `GEMINI_API_KEY` is omitted locally, the backend operates cleanly in local fallback mode.

### 2. Backend Installation & Database Setup (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt
```

> **Tip for OneDrive / `uv` users:** If you use `uv pip install` inside a OneDrive-synced folder on Windows, pass `--link-mode=copy` to prevent filesystem hardlink errors.

Run Alembic database migrations and seed initial taxonomy data (`7` careers, `21` skills, learning resources, and `5` job benchmark templates):

```powershell
.\.venv\Scripts\alembic.exe upgrade head
cd ..
.\backend\.venv\Scripts\python.exe scripts\dev_seed.py
```

Start the FastAPI server from `backend/`:

```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

- **Local API Base URL:** `http://localhost:8000/api`
- **Interactive OpenAPI Docs:** `http://localhost:8000/docs`

### 3. Frontend Installation & Development Server (Windows PowerShell)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://localhost:8000` (configured in [frontend/vite.config.ts](frontend/vite.config.ts)), or uses `VITE_API_URL` if defined.

### 4. Local Docker Compose Stack (PostgreSQL 16 + Backend + Nginx)

```powershell
Copy-Item .env.example .env
docker compose up --build
```

- **Frontend (Nginx):** `http://localhost:3000`
- **Backend (FastAPI + Alembic startup):** `http://localhost:8000/docs`
- **PostgreSQL 16:** `localhost:5432` (persisted via `postgres_data` and `backend_data` Docker volumes)

---

## Environment Variables

All backend settings are validated in [backend/app/core/config.py](backend/app/core/config.py) and templated in [.env.example](.env.example).

| Variable | Required? | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `JWT_SECRET_KEY` | **Required (Prod)** | `change-this-to-a-secure-random-secret-key-at-least-32-chars` | Secret used to sign HS256 JWT tokens (`python -c "import secrets; print(secrets.token_urlsafe(32))"`). |
| `DATABASE_URL` | **Required (Prod)** | `sqlite:///./data/pathpilot.db` | SQLAlchemy DB URL. Use `postgresql+psycopg://user:password@host:5432/dbname` on Render/PostgreSQL. |
| `AUTO_CREATE_TABLES` | Optional | `true` | Automatically bypassed in `production` with PostgreSQL so Alembic handles schema migrations safely. |
| `GEMINI_API_KEY` | Optional (Recommended) | *(empty)* | Google Gemini API key from Google AI Studio. Switches RAG, quizzes, resume tips, and agents from fallback to live LLM inference. |
| `GEMINI_MODEL` | Optional | `gemini-2.5-flash` | Gemini model identifier passed to `langchain-google-genai`. |
| `CORS_ORIGINS` | **Required (Prod)** | `http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173` | Comma-separated list of allowed frontend origins (include `https://pathpilot-ai-app.onrender.com` in production). |
| `CHROMA_PERSIST_DIR` | Optional | `./data/chroma_db` | Directory for ChromaDB persistent vector collections. |
| `UPLOAD_DIR` | Optional | `./data/uploads` | Directory for uploaded student PDFs and analyzed PDF resumes. |
| `MAX_UPLOAD_SIZE_MB` | Optional | `15` | Maximum upload file size for academic PDFs. |
| `EMBEDDING_MODEL` | Optional | `all-MiniLM-L6-v2` | Sentence Transformers embedding model name. |
| `RAG_CHUNK_SIZE` / `RAG_CHUNK_OVERLAP` | Optional | `700` / `120` | Text splitter chunk size and character overlap (`overlap < chunk_size` validated). |
| `RAG_TOP_K` / `RAG_MIN_RELEVANCE_SCORE` | Optional | `5` / `0.22` | Vector retrieval count and minimum cosine similarity threshold. |
| `VITE_API_URL` | **Required (Prod Frontend)** | `http://localhost:8000/api` | Build-time Vite environment variable pointing the SPA to the backend `/api` base URL. |

---

## Render Deployment

PathPilot AI runs in production across two Render services backed by managed PostgreSQL and defined declaratively in [render.yaml](render.yaml).

### Option A: One-Click Blueprint Deployment (`render.yaml`)
1. Push your repository to GitHub with [render.yaml](render.yaml) at the repository root.
2. In the Render Dashboard, choose **New -> Blueprint** and connect `https://github.com/bishwashreechakraborty-gif/PathPilot-AI`.
3. Provide your secret `GEMINI_API_KEY` when prompted (`JWT_SECRET_KEY` and `DATABASE_URL` are wired automatically via `generateValue` and `fromDatabase`).

### Option B: Manual Service Setup

#### 1. Backend — Render Web Service
- **Runtime:** Docker (`Dockerfile Path: ./backend/Dockerfile`, `Docker Context: ./backend`) or native Python Web Service (`Root Directory: backend`).
- **Docker Startup:** `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}` running as non-root `appuser`.
- **Native Python Alternative:**
  - Build Command: `pip install --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt`
  - Start Command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Backend Environment Variables:**
  - `APP_ENV=production`
  - `DEBUG=false`
  - `AUTO_CREATE_TABLES=false`
  - `JWT_SECRET_KEY=<32+ char random secret>`
  - `DATABASE_URL=<Render PostgreSQL URL>`
  - `CORS_ORIGINS=https://pathpilot-ai-app.onrender.com`
  - `GEMINI_API_KEY=<your Google AI Studio key>`
  - `CHROMA_PERSIST_DIR=/app/data/chroma_db` and `UPLOAD_DIR=/app/data/uploads` (mount a persistent disk at `/app/data` on paid instances for durable file/vector storage)
- **Health Check Path:** `/api/health`

#### 2. Frontend — Render Static Site
- **Root Directory:** `frontend`
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `dist`
- **Rewrite Rule (Render Dashboard -> Redirects/Rewrites):** Add `Source: /*` -> `Destination: /index.html` (`Action: Rewrite`) so client-side React Router paths (`/dashboard`, `/readiness`, `/resume`, etc.) reload cleanly.
- **Frontend Environment Variable:**
  - `VITE_API_URL=https://pathpilot-ai-backend-mma2.onrender.com/api`

#### 3. Deployment Verification
```powershell
# Confirm backend health & database connectivity
Invoke-RestMethod -Uri "https://pathpilot-ai-backend-mma2.onrender.com/api/health"
```
Then open `https://pathpilot-ai-app.onrender.com`, verify default Warm Botanical Light mode, switch to Dark mode, register a test student, upload a study PDF, and confirm `/api` calls succeed without CORS errors.

---

## Testing & ML Evaluation

Commands below reflect the exact test runners configured in [backend/pyproject.toml](backend/pyproject.toml) and [frontend/package.json](frontend/package.json). When running offline without downloading HuggingFace weights, test runs use deterministic 384-d hash embeddings (`PATHPILOT_OFFLINE_EMBEDDINGS=1` in [tests/conftest.py](tests/conftest.py)) and mocked HTTP responses for external GitHub API tests.

### Backend Linter & Pytest Suite
```powershell
backend\.venv\Scripts\ruff.exe check backend/app tests --config backend/pyproject.toml
backend\.venv\Scripts\python.exe -m pytest tests/ -v
```
- Latest local verification run: Ruff passed (`All checks passed!`) and all **23 backend tests passed** across 8 test modules (covering auth/profile isolation, PDF validation, RAG citations & prompt-injection delimiters, quiz duplicate prevention, ML cosine/gap math, LangGraph agent persistence, bidirectional roadmap synchronization, and all 9 advanced modules).

### Frontend Component Tests & Production Build
```powershell
cd frontend
npm test
npm run build
```
- Latest local verification run: **10/10 Vitest component tests passed** (mocked `fetch` responses covering default light mode, dark mode persistence, landing/login/register, dashboard, documents, quizzes, settings, and all 9 advanced pages), and `tsc -b && vite build` built cleanly with zero TypeScript errors.

### ML & RAG Evaluation Harness
```powershell
backend\.venv\Scripts\python.exe ml/evaluation/evaluate.py
```
- Evaluates retrieval `precision_at_3`, `recall_at_3`, `mrr`, `top1_term_groundedness`, exact `Skill Gap = max(0, Target - Current)` checks, and cosine-similarity career matching against the documented synthetic benchmark in [ml/datasets/eval_benchmark.json](ml/datasets/eval_benchmark.json). Latest offline evaluation run reported `recall_at_3: 1.0`, `precision_at_3: 0.3333`, `mrr: 0.875`, `top1_term_groundedness: 0.75`, `skill_gap_formula_exact: true`, and `career_cosine_top1_accuracy: 1.0`.

---

## Limitations & Future Roadmap

### Current Known Limitations
- **Image-only scanned PDFs:** Academic PDFs and resumes without selectable text layers require OCR preprocessing prior to upload.
- **K-Means exploratory clustering threshold:** Cohort clustering automatically remains disabled (`insufficient_data`) until at least 10 real student profiles contain assessed skill vectors.
- **Unauthenticated GitHub API rate limits:** Without an optional transient `X-GitHub-Token` header or server `GITHUB_TOKEN`, GitHub REST inspection is subject to GitHub's 60 requests/hour unauthenticated limit.
- **Gemini dependency for live LLM generation:** Leaving `GEMINI_API_KEY` empty runs synthesis, quiz generation, and interview feedback in clearly labeled deterministic fallback mode.
- **Single-page streaming & local execution note:** AI assistant responses currently return complete JSON payloads rather than token-by-token Server-Sent Events (SSE), and local `docker compose up --build` execution was not run in the most recent local test pass.

### Future Enhancements
- OCR fallback pipeline (e.g., Tesseract) for scanned lecture notes and image-based PDF resumes.
- Streaming SSE responses for RAG chat and LangGraph agent steps.
- Spaced-repetition flashcard reviews linked directly to Adaptive Study Planner schedules.
- Additional developer coding-platform connectors (e.g., LeetCode / competitive programming telemetry) alongside GitHub.

---

## Additional Documentation & Contributors

### Documentation
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [REST API Reference](docs/API_DOCUMENTATION.md)
- [AI, ML & Knowledge Graph Design](docs/AI_ML_DESIGN.md)
- [Multi-Agent LangGraph Workflow](docs/AGENT_WORKFLOW.md)
- [Security Architecture](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Testing Guide](docs/TESTING.md)
- [Live Demo Script](docs/DEMO_SCRIPT.md)

### Contributors
- **Bishwashree Chakraborty** — Repository Maintainer ([GitHub](https://github.com/bishwashreechakraborty-gif/PathPilot-AI))
- Contributions, bug reports, and pull requests are welcome via GitHub Issues and PRs.

---

## License

Released under the [MIT License](LICENSE).
