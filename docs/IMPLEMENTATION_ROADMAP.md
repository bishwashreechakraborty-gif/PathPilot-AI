# PathPilot AI — Engineering Transformation Roadmap

This roadmap tracks the phased upgrade of PathPilot AI from baseline prototype to production-ready portfolio application.

## Phase 1: Inspect & Plan
- [x] Inspect entire backend, frontend, DB/Alembic, ML, Docker, and test suites
- [x] Record verified baseline metrics
- [x] Create `docs/PROJECT_AUDIT.md`, `docs/IMPLEMENTATION_ROADMAP.md`, and `docs/ARCHITECTURE.md`

## Phase 2: Stabilize (Priority 1 — Critical Bug Fixes)
- [x] **Quiz Integrity:** Enforce `409 Conflict` duplicate-submission guard, upgrade document-grounded fallback questions, and add `topic_feedback`
- [x] **Multi-Agent Persistence:** Persist `/api/agents/run` prompts, specialist agent responses, citations, and traces into `conversations` and `messages`
- [x] **Recommendation <-> Roadmap Sync:** Bidirectional idempotent completion synchronization without duplicate `ProgressRecord` rows
- [x] **All 21 Skills Accessible:** Removed slice caps; added search and category filters in `OnboardingPage` and `SettingsPage`
- [x] **Document Chunk Preview & Safe Deletion:** Added `GET /api/documents/{id}` modal in `DocumentsPage`, `ConfirmDialog` for deletes, and `import pymupdf`
- [x] **Frontend Reliability:** Added `ToastProvider`, `ErrorBoundary`, loading skeletons, empty states, and consistent error feedback

## Phase 3: AI/ML Enhancement (Priority 2)
- [x] **RAG Academic Assistant:** Added `retrieval_debug` metadata and UI debug toggle in `AssistantPage`
- [x] **LangGraph Coordinator:** Added Gemini-assisted intent classification with deterministic fallback, bounded retries, timeout guard, and duration traces
- [x] **Recommendations & Roadmap:** Added dedicated `RecommendationsPage` (`/recommendations`) and verified prerequisite preservation

## Phase 4: Professional Frontend & UI/UX (Priority 3)
- [x] Upgraded all 14 frontend routes/pages and configured Vite `manualChunks` splitting (`react`, `charts`, `icons`)

## Phase 5: Security Hardening (Priority 4)
- [x] Audited endpoints for BOLA/IDOR, blocked duplicate quiz submissions, added centralized 422/500 exception handlers, and verified `.env.example`

## Phase 6: Database & Backend Engineering (Priority 5)
- [x] Guarded `Base.metadata.create_all` via `should_auto_create_tables` so Alembic manages production Postgres cleanly
- [x] Added pagination (`limit`, `offset`) to `/api/documents`, `/api/conversations`, and `/api/quizzes/history`
- [x] Configured Ruff in `backend/pyproject.toml` and achieved 0 lint errors

## Phase 7: Testing & Quality Assurance (Priority 6)
- [x] Expanded backend Pytest suite to 18 tests (`test_upgrades_and_bola.py` added)
- [x] Expanded frontend Vitest suite to 6 tests (`App.test.tsx`)
- [x] Verified production Vite build & ML evaluation harness

## Phase 8: DevOps & CI/CD (Priorities 7 & 8)
- [x] Optimized `backend/Dockerfile` (multi-stage CPU PyTorch, non-root `appuser`, healthcheck)
- [x] Created `.github/workflows/ci.yml`
- [ ] Run `docker compose up --build` on host with active Docker daemon (blocked in sandboxed environment)

## Phase 9: Portfolio Documentation & Final Verification (Priorities 9 & 10)
- [x] Created all required docs under `docs/` and updated `README.md` with Mermaid diagrams
- [x] Final verification suite run (Ruff, Pytest, Vitest, Vite build, ML eval)
