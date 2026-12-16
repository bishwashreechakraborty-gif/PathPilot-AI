# PathPilot AI

**An Intelligent AI-Powered Personalized Learning & Career Readiness Platform**

PathPilot AI is a full-stack AI/ML web application built for Computer Science Engineering students preparing for technical internships and software engineering / AI / ML placements. It integrates grounded Retrieval-Augmented Generation (RAG), deterministic Machine Learning skill-gap analysis, explainable recommendations, LangGraph multi-agent orchestration, dynamic learning roadmaps, real-data analytics, and downloadable PDF reports.

---

## Problem Statement
Undergraduate engineering students often struggle to connect scattered lecture PDFs, self-study tutorials, and placement requirements into a measurable plan. Generic chatbots hallucinate answers without source citations and lack visibility into a student's actual skill gaps or weekly schedule. **PathPilot AI** bridges this gap with a student-isolated, evidence-backed learning and career readiness platform.

---

## Key Features
- **Authentication & Student Profiles:** Bcrypt password hashing, HS256 JWT authentication, protected routes, degree/semester tracking, study preferences, and onboarding wizard.
- **AI Document Intelligence (PDF + ChromaDB):** Strict PDF validation (`%PDF-` magic bytes, 15 MB cap), PyMuPDF text extraction, overlapping recursive chunking, Sentence Transformers (`all-MiniLM-L6-v2`) embeddings, and strict per-student vector isolation.
- **RAG Academic Assistant:** Semantic retrieval, cosine similarity ranking, grounded answers with document & page citations, prompt-injection delimiters, low-context abstention, and persistent multi-conversation history.
- **Adaptive AI Quiz Generator:** Generates validated beginner/intermediate/advanced MCQs from uploaded PDFs or target skills, scores deterministically with explanations, and calibrates student skill proficiency.
- **ML Skill-Gap Analyzer:** Calculates `Skill Gap = max(0, Target Proficiency - Student Proficiency)`, ranks 7 CSE career paths via Scikit-learn Cosine Similarity, identifies weak topics, and guards exploratory K-Means behind a minimum sample threshold (`>= 10` real students).
- **Explainable Recommendation Engine:** Topological prerequisite sorting, content-based resource matching (aligned to learning style & difficulty), study-hour estimation, and transparent reasoning.
- **LangGraph Multi-Agent System:** Coordinator + 5 specialized agents (`Academic Tutor`, `Skill Analysis`, `Career Planning`, `Quiz Agent`, `Progress Monitoring`) with typed state, bounded retries, execution traces, and deterministic service boundaries.
- **Dynamic Roadmap & Real-Data Analytics:** Week-by-week prerequisite roadmap with live progress tracking, interactive Recharts dashboards backed 100% by database records, and ReportLab PDF exports (`progress`, `skills`, `roadmap`).
- **Career Readiness Intelligence & Technical Showcase:** Four-dimension readiness scoring (`40%` Skills, `25%` Aptitude, `20%` Projects/ATS, `15%` Interviews) plus an interactive showcase of architecture telemetry and ML/RAG metrics.
- **AI Resume Analyzer & Mock Interview Studio:** PDF resume parsing with ATS job-description keyword matching alongside role-specific technical/HR mock interviews with rubric grading and persisted history.
- **GitHub Portfolio Evaluator & Knowledge Graph:** Real GitHub REST API inspection (`httpx`, optional transient PAT header) plus a NetworkX directed graph linking careers, skills, prerequisites, resources, and repositories.
- **Adaptive Study Planner, Smart Job Matcher & Achievements:** Personalized weekly study schedules, real job-posting skill alignment + application tracking, learning streaks, and 8 achievement badges.

---

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript + Tailwind + Recharts"] -->|REST + JWT| API["FastAPI Backend"]
    API --> AUTH["JWT, Bcrypt, SlowAPI, Isolation Guards"]
    API --> DB[("PostgreSQL / SQLAlchemy + Alembic")]
    API --> VDB[("ChromaDB Vector Store")]
    API --> RAG["PyMuPDF + SentenceTransformers + Gemini"]
    API --> ML["Scikit-learn + NumPy + Pandas"]
    API --> LG["LangGraph Multi-Agent Workflow"]
```

For deeper documentation, see:
- [PROJECT_PLAN.md](PROJECT_PLAN.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)
- [docs/TECHNICAL_GUIDE.md](docs/TECHNICAL_GUIDE.md)
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)
- [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md)

---

## Technology Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, Vitest
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, SlowAPI, ReportLab
- **Databases:** PostgreSQL 16 (production/Docker), SQLite (zero-setup local dev/tests), ChromaDB
- **AI & ML:** Google Gemini API (`langchain-google-genai`), LangChain, LangGraph, Sentence Transformers, PyMuPDF, Scikit-learn, NumPy, Pandas
- **Deployment:** Docker, Docker Compose, Nginx, Vercel-compatible frontend

---

## Project Structure

```text
PathPilot AI/
├── backend/
│   ├── alembic/              # Database migrations
│   ├── app/
│   │   ├── agents/           # LangGraph multi-agent orchestrator
│   │   ├── api/              # FastAPI REST endpoints
│   │   ├── core/             # Config, JWT security, logging, rate limiter
│   │   ├── db/               # Session, base, idempotent seed data
│   │   ├── ml/               # Skill-gap analyzer & recommendation engine
│   │   ├── models/           # 26 normalized SQLAlchemy ORM models
│   │   ├── rag/              # PyMuPDF, embeddings, ChromaDB, RAG pipeline
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # Core & advanced domain services
│   ├── Dockerfile
│   ├── pyproject.toml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/              # Typed REST & file-download client
│   │   ├── components/       # AppShell, ProtectedRoute, UI primitives
│   │   ├── context/          # AuthContext, ThemeContext (Warm Botanical light/dark)
│   │   ├── pages/            # 23 application pages
│   │   └── types/            # Shared TypeScript interfaces
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vercel.json
│   └── package.json
├── ml/
│   ├── datasets/             # Provenance-documented evaluation dataset
│   └── evaluation/           # Precision@K, Recall@K, MRR, Cosine evaluation
├── docs/                     # Technical guide, demo script, test report
├── scripts/                  # Database seed script
├── tests/                    # Pytest unit & integration test suite
├── docker-compose.yml
├── .env.example
└── LICENSE
```

---

## Environment Configuration
Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Key environment variables:
- `JWT_SECRET_KEY`: Random 32+ character secret for signing JWT tokens.
- `DATABASE_URL`: PostgreSQL connection string (`postgresql+psycopg://...`) or SQLite (`sqlite:///./data/pathpilot.db`).
- `GEMINI_API_KEY`: Optional Google Gemini API key from Google AI Studio. When omitted, PathPilot AI runs in a clearly labeled **local development fallback mode** without crashing.

---

## Running Locally (Development)

### 1. Backend Setup
```powershell
cd backend
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
API OpenAPI documentation will be available at `http://localhost:8000/docs`.

### 2. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Running with Docker Compose
```bash
cp .env.example .env
docker compose up --build
```
- Frontend (Nginx): `http://localhost:3000`
- Backend (FastAPI): `http://localhost:8000/docs`
- PostgreSQL 16: `localhost:5432`

---

## Testing & ML Evaluation

### Backend Pytest Suite
```powershell
backend\.venv\Scripts\python.exe -m pytest tests/ -v
```

### Frontend Build & Component Tests
```powershell
cd frontend
npm run build
npm test
```

### ML & RAG Evaluation Harness
```powershell
backend\.venv\Scripts\python.exe ml/evaluation/evaluate.py
```

---

## Known Limitations & Future Enhancements
- **Scanned PDFs:** Image-only PDFs without embedded text require OCR preprocessing before indexing.
- **Exploratory Clustering:** K-Means cohort clustering activates automatically once 10+ real student profiles contain assessed skill data.
- **Future Enhancements:** LeetCode/competitive-programming connector, spaced-repetition flashcard reviews, and streaming SSE responses for agent workflows.

---

## License
Released under the [MIT License](LICENSE).
