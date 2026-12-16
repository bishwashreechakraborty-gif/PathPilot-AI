# PathPilot AI — System Architecture

## 1. High-Level System Architecture

```mermaid
flowchart LR
    Browser["Student Browser (React 18 + TypeScript + Tailwind + Recharts)"] -->|HTTPS / REST + Bearer JWT| API["FastAPI Gateway"]
    API --> SEC["Security Layer (JWT, Bcrypt, SlowAPI, Ownership Guard)"]
    API --> SVC["Deterministic Domain Services"]
    SVC --> DB[("PostgreSQL 16 / SQLite (SQLAlchemy 2.0 + Alembic)")]
    SVC --> VDB[("ChromaDB Persistent Vector Store")]
    SVC --> RAG["RAG Pipeline (PyMuPDF, SentenceTransformers, Recursive Splitter)"]
    SVC --> ML["ML Engine (Scikit-learn Cosine Similarity, Gap Scoring, Recommender)"]
    SVC --> LG["LangGraph Multi-Agent Orchestrator (6 Agents)"]
    SVC --> KG["NetworkX Knowledge Graph & Readiness Engine"]
    SVC --> GH["GitHub REST API Client (httpx)"]
    RAG --> GEM["Google Gemini API (with Local Fallback)"]
    LG --> GEM
    LG --> SVC
```

## 2. Architectural Principles
1. **Deterministic Core + Bounded LLM Reasoning:** Numerical calculations (quiz grading, proficiency calibration, `Skill Gap = max(0, Target - Current)`, composite Readiness Intelligence weights `40% Skills / 25% Aptitude / 20% Projects / 15% Interviews`, cosine similarity career matching, NetworkX shortest-path centrality, roadmap week packing, and analytics) run in deterministic Python services. Gemini is used strictly for grounded RAG synthesis, MCQ authoring, intent classification, resume recommendations, and interview evaluation commentary.
2. **Strict Multi-Tenant Student Isolation:** Every SQL query filters by `user_id == current_user.id`, and every ChromaDB vector query enforces `where={"user_id": {"$eq": user_id}}` plus defensive post-retrieval ownership verification. Transient GitHub PATs passed via `X-GitHub-Token` are never stored in the database.
3. **Untrusted Document Boundary:** Text extracted from uploaded PDFs (both study materials and PDF resumes) is wrapped inside `<untrusted_document_context>` delimiters with explicit system instructions never to execute commands found in uploaded materials.
4. **Offline & Local Development Resilience:** Missing `GEMINI_API_KEY` or offline embedding environments switch cleanly into explicitly labeled `local_fallback` and deterministic 384-d hash-projection modes without masking production configuration needs.

## 3. Repository Structure
- `backend/app/api/`: Versioned FastAPI REST routers (`/api/auth`, `/api/profile`, `/api/documents`, `/api/chat`, `/api/conversations`, `/api/quizzes`, `/api/skills`, `/api/careers`, `/api/recommendations`, `/api/roadmap`, `/api/agents`, `/api/dashboard`, `/api/reports`, `/api/readiness`, `/api/resumes`, `/api/interviews`, `/api/github`, `/api/planner`, `/api/jobs`, `/api/knowledge-graph`, `/api/achievements`, `/api/showcase`).
- `backend/app/models/` & `backend/alembic/`: 26 normalized ORM tables (18 core + 8 advanced module tables) and schema migrations.
- `backend/app/rag/`: PyMuPDF validation/extraction, embeddings, ChromaDB store, and RAG service.
- `backend/app/ml/`: Skill-gap scoring, cosine similarity career matcher, exploratory K-Means guard, and explainable prerequisite-ordered recommender.
- `backend/app/agents/`: LangGraph `StateGraph` with Coordinator + 5 specialist agents.
- `backend/app/services/`: Quiz evaluation, roadmap construction/sync, analytics aggregation, ReportLab PDF generation, Readiness Engine, Resume Analyzer, Mock Interview Studio, GitHub Evaluator, Adaptive Planner, Job Matcher, NetworkX Knowledge Graph, Achievements/Streaks, and Technical Showcase.
- `frontend/src/`: Warm Botanical React SPA with 23 pages (including 9 advanced modules), shared UI components (`AppShell`, `ToastContext`, `ErrorBoundary`, `ConfirmDialog`), typed API client, and Vitest suite.
- `ml/`: Provenance-documented synthetic benchmark dataset and offline evaluation script (`Precision@K`, `Recall@K`, `MRR`, `Cosine Similarity`).
- `.github/workflows/ci.yml`: Automated CI pipeline for backend lint/tests, frontend typecheck/tests/build, and Docker Compose config validation.
