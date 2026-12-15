# PathPilot AI — Implementation Checklist

Track progress strictly in priority order. Each milestone is marked `[x]` only after implementation AND verification/testing.

## Priority 1: Project Planning and Architecture
- [x] Inspect workspace and development toolchain (`uv`, Python 3.12, Node 26, npm, Git, Docker)
- [x] Create `PROJECT_PLAN.md`
- [x] Create `ARCHITECTURE.md`
- [x] Create `DATABASE_SCHEMA.md`
- [x] Create `IMPLEMENTATION_CHECKLIST.md`

## Priority 2: Repository Structure and Development Environment
- [x] Establish monorepo folders (`backend/`, `frontend/`, `ml/`, `docs/`, `tests/`, `scripts/`)
- [x] Configure Python environment (`uv` venv, `backend/pyproject.toml`, `backend/requirements.txt`)
- [x] Configure Frontend environment (`frontend/package.json`, Vite, TypeScript, Tailwind CSS)
- [x] Create `.env.example`, `.gitignore`, and `LICENSE`

## Priority 3: Database Design and Backend Foundation
- [x] Create FastAPI core config, logging, CORS, error handling, health endpoint
- [x] Implement normalized SQLAlchemy 2.0 models (all 18 tables)
- [x] Configure Alembic migrations and initial migration (`cdf522d66a01_initial_schema.py`)
- [x] Seed 7 Career Profiles, 21 canonical Skills, CareerSkills, and LearningResources

## Priority 4: Authentication and Student Profiles
- [x] Implement bcrypt password hashing and JWT access token creation/verification
- [x] Build `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- [x] Build `/api/profile` (get/update career goal, study hours, learning style, self-rated skills, onboarding)
- [x] Write and run Pytest auth & isolation tests

## Priority 5: Frontend Foundation and Dashboard Layout
- [x] Build Tailwind design tokens (Deep Navy, Purple, Electric Blue, light & dark modes)
- [x] Build AuthContext, ThemeContext, and typed API client
- [x] Build Landing, Register, Login, Onboarding, and responsive AppShell layout
- [x] Verify frontend TypeScript build (`tsc -b && vite build`)

## Priority 6: PDF Upload and Document Intelligence
- [x] Implement strict PDF validation (MIME, `%PDF-` magic bytes, size cap)
- [x] Implement PyMuPDF extraction, text cleaning, and overlapping chunking
- [x] Implement Sentence Transformers embedding + deterministic offline fallback + ChromaDB storage with `user_id` metadata
- [x] Build `/api/documents/upload`, `/api/documents`, `/api/documents/{id}` (delete + detail)
- [x] Build Document Management frontend page & test isolation

## Priority 7: RAG-Based Academic Assistant
- [x] Implement query embedding, ChromaDB similarity search, ranking, and threshold filtering
- [x] Implement Gemini grounded prompting with untrusted-document delimiters & local fallback
- [x] Build `/api/chat`, `/api/conversations`, `/api/conversations/{id}`
- [x] Build AI Academic Assistant frontend page with citations & multi-conversation sidebar

## Priority 8: Diagnostic Quizzes and Skill Assessment
- [x] Implement document-based & topic-based MCQ generation with strict JSON validation
- [x] Build `/api/quizzes/generate`, `/api/quizzes/{id}/submit`, `/api/quizzes/history`
- [x] Update `student_skills` and `progress_records` deterministically on quiz submission
- [x] Build Quiz & Assessment frontend page

## Priority 9: Machine Learning Skill-Gap Analysis
- [x] Implement `Skill Gap = max(0, Target - Current)` and deterministic proficiency estimation
- [x] Implement Scikit-learn Cosine Similarity career matching across all 7 career profiles
- [x] Implement optional exploratory K-Means segmentation (with minimum sample guard)
- [x] Build `/api/skills`, `/api/skills/gaps`, `/api/careers`
- [x] Build Skill Gap Analysis and Career Exploration frontend pages

## Priority 10: Personalized Recommendation Engine
- [x] Implement explainable content-based recommendation scoring & prerequisite ordering
- [x] Build `/api/recommendations`, `/api/recommendations/refresh`, completion actions
- [x] Connect recommendation updates to assessment submissions

## Priority 11: Multi-Agent AI Architecture (LangGraph)
- [x] Implement `AgentState` and LangGraph workflow with Coordinator + 5 specialist agents
- [x] Enforce bounded retries, tool permissions, deterministic service calls, and trace logging
- [x] Expose `/api/agents/run` and integrate into Assistant / Agent Hub UI

## Priority 12: Learning Roadmap and Progress Tracking
- [x] Implement roadmap generator (weekly targets, prerequisites, resources, dynamic progress %)
- [x] Build `/api/roadmap`, `POST /api/roadmap`, `PATCH /api/roadmap/topics/{topic_id}`
- [x] Build Learning Roadmap frontend page

## Priority 13: Dashboard Analytics and Reporting
- [x] Build `/api/dashboard/summary` and `/api/dashboard/analytics` backed 100% by DB queries
- [x] Build `/api/reports/{report_type}` generating downloadable PDF reports via ReportLab
- [x] Build Student Dashboard, Analytics, and Profile & Settings frontend pages

## Priority 14: Security, ML Evaluation, and Automated Testing
- [x] Add SlowAPI rate limiting on AI endpoints and prompt-injection checks
- [x] Build `ml/evaluation/` scripts and provenance-documented evaluation dataset
- [x] Run full Pytest backend & integration test suite + Vitest frontend component tests

## Priority 15: Dockerization and Deployment Preparation
- [x] Create `backend/Dockerfile`, `frontend/Dockerfile` (Nginx), `frontend/vercel.json`, and `docker-compose.yml`
- [ ] Run `docker compose up --build` on host with active Docker daemon (blocked in sandboxed environment)

## Priority 16: Documentation and Portfolio Presentation
- [x] Create comprehensive `README.md` and `docs/` technical reference files
- [x] Create demo script & verification report (`docs/TESTING_REPORT.md`, `docs/DEMO_SCRIPT.md`)
- [x] Final end-to-end verification and `IMPLEMENTATION_CHECKLIST.md` update
