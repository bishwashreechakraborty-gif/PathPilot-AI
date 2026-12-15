# PathPilot AI — Codebase Audit Report (Baseline)

**Audit Date:** 2026-12-15  
**Scope:** Full-stack repository audit (FastAPI backend, SQLAlchemy/Alembic DB, ChromaDB RAG, Scikit-learn ML, LangGraph agents, React/TypeScript frontend, Docker/Nginx, tests).

---

## 1. Baseline Verification Results
- **Backend Pytest (`backend/.venv/Scripts/python.exe -m pytest tests/ -v`):** 14/14 passed (79.29s; 1 `FutureWarning` from `import fitz` in `pdf_processor.py`).
- **Frontend Production Build (`npm.cmd run build`):** `tsc -b && vite build` passed (0 TypeScript errors; main JS bundle `689.37 kB` triggers Vite >500 kB chunk warning).
- **Frontend Component Tests (`npm.cmd test`):** 3/3 passed (`LandingPage`, `LoginPage`, `RegisterPage` in `frontend/src/test/App.test.tsx`).
- **ML Evaluation Harness (`ml/evaluation/evaluate.py`):** `recall_at_3 = 1.0`, `precision_at_3 = 0.3333`, `mrr = 0.875`, `top1_term_groundedness = 0.75`, `skill_gap_formula_exact = true`, `career_cosine_top1_accuracy = 1.0` on `ml/datasets/eval_benchmark.json` (offline deterministic hash embeddings).
- **Backend Linter (`ruff check backend/app tests`):** 206 baseline findings (import ordering, type annotation style, unused `noqa`, FastAPI `Depends` in defaults, blind `Exception` catches).
- **Alembic Status:** `cdf522d66a01 (head)` against SQLite; PostgreSQL and Docker Compose not yet executed live (Docker daemon inaccessible inside sandbox).

---

## 2. Inventory of Existing Implementation

| Area | Implemented Files | Status |
|---|---|---|
| Auth & Profiles | `api/auth.py`, `api/profile.py`, `core/security.py`, `models/user.py` | Functional (bcrypt, HS256 JWT, profile & self-rating endpoints) |
| Document Intelligence | `api/documents.py`, `rag/pdf_processor.py`, `rag/embeddings.py`, `rag/vector_store.py` | Functional (`%PDF-` validation, PyMuPDF, ChromaDB `user_id` filter) |
| RAG Assistant | `api/chat.py`, `rag/rag_service.py`, `models/conversation.py` | Functional (grounded citations, untrusted delimiters, abstention, DB conversations) |
| AI Quiz Generator | `api/quizzes.py`, `services/quiz_service.py`, `models/quiz.py` | Partial gaps (duplicate submission allowed; document fallback uses simple cloze masking; `CURATED_BANK` limited to 4 topics) |
| ML Skill-Gap & Recommender | `ml/skill_gap.py`, `ml/recommender.py`, `api/skills.py`, `api/recommendations.py` | Functional; minor gap: recommendation completion does not sync roadmap topic status |
| LangGraph Multi-Agent | `agents/orchestrator.py`, `api/agents.py` | Partial gaps (conversations not persisted to DB; keyword-only coordinator routing; no explicit timeout wrapper) |
| Roadmap & Dashboard & PDF | `services/roadmap_service.py`, `services/dashboard_service.py`, `services/report_service.py` | Functional |
| Frontend (13 Pages) | `frontend/src/pages/*.tsx`, `AppShell.tsx`, `AuthContext.tsx`, `ThemeContext.tsx` | Partial gaps (no document chunk preview modal, skill sliders capped at 8/10 of 21, no toast system, no ErrorBoundary, no delete confirm dialog, `AssistantPage` multi-agent turns lost on refresh, Recommendations view only embedded inside SkillGapPage) |
| DevOps & CI/CD | `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, `nginx.conf` | Gaps (no `.github/workflows/ci.yml`, `backend/Dockerfile` installs GPU PyTorch wheels, non-root user missing, `main.py` runs `create_all` unconditionally) |

---

## 3. Specific Technical Gaps Identified

### Priority 1 (Critical Functionality & Bugs)
1. **Duplicate Quiz Submission:** `POST /api/quizzes/{quiz_id}/submit` allows submitting the same quiz multiple times, repeatedly incrementing `StudentSkill.assessments_count` and inflating confidence/history.
2. **Document-Grounded Quiz Fallback Quality:** `_build_document_grounded_questions` generates repetitive fill-in-the-blank questions with fixed fake distractors (`"Static Binary Compilation"`, etc.) rather than varied comprehension questions derived from chunk concepts.
3. **Multi-Agent Conversation Persistence:** `POST /api/agents/run` returns ephemeral JSON; `AssistantPage.tsx` stores multi-agent messages only in React state, losing history on refresh.
4. **Recommendation <-> Roadmap Sync:** Completing a recommendation (`PATCH /api/recommendations/{id}/complete`) does not mark the corresponding `RoadmapTopic` completed (and vice versa), causing mismatched progress metrics.
5. **Truncated Skill Self-Ratings:** `OnboardingPage.tsx` (`skills.slice(0, 8)`) and `SettingsPage.tsx` (`skills.slice(0, 10)`) hide more than half of the 21 seeded skills, with no search or category filter.
6. **Document Chunk Preview Missing:** `GET /api/documents/{document_id}` returns chunk metadata and previews, but `DocumentsPage.tsx` has no preview modal/drawer.
7. **Frontend Reliability & UX:** No toast notification system, no React ErrorBoundary, no confirmation dialog before deleting documents or conversations, and `PyMuPDF` uses deprecated `import fitz`.

### Priority 2 (AI / ML & Orchestration)
1. **RAG Debug & Inspection:** `/api/chat` and `AssistantPage.tsx` do not surface retrieval debug metadata (top-k requested, threshold used, candidate count vs filtered count, chunk previews).
2. **LangGraph Coordinator:** `coordinator_node` uses deterministic keyword matching only instead of Gemini-assisted intent classification (with deterministic fallback), lacks explicit timeout protection, and does not persist traces to `Conversation`/`Message`.
3. **Dedicated Recommendations View:** Recommendations currently live only at the bottom of `SkillGapPage.tsx` and as a preview on `DashboardPage.tsx` rather than having a dedicated `/recommendations` page + navigation item alongside `SkillGapPage`.

### Priority 3–8 (UI/UX, Security, DB, Testing, DevOps, CI/CD, Docs)
- **Backend Engineering & DB:** Redundant `Base.metadata.create_all` in `main.py` lifespan alongside Alembic; missing centralized JSON exception handlers; no pagination query parameters on growing list endpoints (`/documents`, `/conversations`, `/quizzes/history`).
- **Frontend Testing:** Only 3 smoke tests exist (all mocking 401); zero tests cover authenticated workflows (chat, documents, quizzes, skills, roadmap, error handling).
- **Docker & CI/CD:** `backend/Dockerfile` pulls default PyTorch (~2GB+ CUDA libs) instead of CPU-only PyTorch, runs as root, and `.github/workflows/ci.yml` does not exist yet.
- **Documentation:** Required docs under `docs/` (`API_DOCUMENTATION.md`, `AI_ML_DESIGN.md`, `AGENT_WORKFLOW.md`, `DEPLOYMENT.md`, `TESTING.md`, `SECURITY.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`) need to be created/standardized.
