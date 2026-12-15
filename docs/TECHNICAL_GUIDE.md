# PathPilot AI — Technical Reference Guide

## 1. System Architecture
PathPilot AI follows a layered, modular architecture separating API transport, security guards, deterministic domain services, RAG vector pipelines, Machine Learning analytics, and LangGraph multi-agent orchestration:

- **Frontend (`frontend/`):** React 18 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide icons. Supports light/dark modes, responsive drawer navigation, JWT persistence, and live data charts.
- **API Layer (`backend/app/api/`):** FastAPI REST routers with Pydantic v2 validation, SlowAPI rate limiting on expensive AI endpoints, and OpenAPI docs at `/docs`.
- **Persistence (`backend/app/models/`, `backend/alembic/`):** 18 normalized SQLAlchemy 2.0 tables managed via Alembic migrations (PostgreSQL 16 in Docker/production, SQLite supported for isolated tests/local quick-start).
- **Vector Store (`backend/app/rag/`):** ChromaDB persistent collection (`pathpilot_documents`) storing 384-d embeddings with strict `user_id` metadata isolation.

## 2. RAG Academic Assistant Pipeline
1. **Validation & Extraction (`pdf_processor.py`):** Verifies `.pdf` extension, non-empty size (<= 15 MB), and `%PDF-` magic bytes. Extracts clean page-level text via PyMuPDF (`fitz`).
2. **Chunking:** Splits text using `RecursiveCharacterTextSplitter` (`chunk_size=700`, `chunk_overlap=120`) while preserving `page_number`, `document_id`, `filename`, and `user_id`.
3. **Embeddings (`embeddings.py`):** Generates normalized 384-d vectors with `SentenceTransformer("all-MiniLM-L6-v2")` (with a deterministic 384-d hash-projection fallback when offline).
4. **Retrieval & Grounding (`rag_service.py`):** Queries ChromaDB with `where={"user_id": {"$eq": user_id}}`, ranks by cosine similarity, enforces relevance threshold + lexical keyword safeguard, wraps chunks inside `<untrusted_document_context>` delimiters against prompt injection, and abstains when relevant context is absent.

## 3. Machine Learning & Recommendation Workflow
- **Deterministic Proficiency Estimation:** Combines difficulty-weighted quiz assessment averages (80% weight once assessed) with initial self-ratings (20% weight).
- **Skill-Gap Scoring (`skill_gap.py`):**
  $$\text{Skill Gap}_i = \max(0, \text{Target Proficiency}_i - \text{Student Proficiency}_i)$$
- **Career Matching:** Uses `sklearn.metrics.pairwise.cosine_similarity` between the student's 21-skill proficiency vector and each of the 7 career requirement vectors.
- **Content-Based Recommendations (`recommender.py`):** Ranks gaps by `(gap / target) * importance_weight * core_multiplier`, performs topological prerequisite sorting so foundational skills precede advanced ones, matches resources to `learning_style` and `preferred_difficulty`, and emits human-readable explanations.
- **Exploratory K-Means:** Guarded by `MIN_CLUSTER_SAMPLES = 10` real student vectors; returns `insufficient_data` below threshold rather than fabricating synthetic cohorts.

## 4. LangGraph Multi-Agent Workflow (`agents/orchestrator.py`)
```mermaid
flowchart TD
    START((Start)) --> COORD[Coordinator Agent]
    COORD -->|academic_tutor| AT[Academic Tutor Agent]
    COORD -->|skill_analysis| SA[Skill Analysis Agent]
    COORD -->|career_planning| CP[Career Planning Agent]
    COORD -->|quiz_agent| QA[Quiz Agent]
    COORD -->|progress_monitoring| PM[Progress Monitoring Agent]
    AT --> END((End))
    SA --> END
    CP --> END
    QA --> END
    PM --> END
```
- **Guardrails:** Typed `AgentState`, bounded retries (`MAX_RETRIES = 2`), per-node execution trace (`agent`, `status`, `attempts`, `latency_ms`), and strict tool isolation (no direct raw SQL access).

## 5. REST API Reference
| Domain | Method & Path | Purpose |
|---|---|---|
| System | `GET /api/health` | Health status & active LLM mode |
| Auth | `POST /api/auth/register` | Register student & initialize profile |
| Auth | `POST /api/auth/login` | Authenticate & issue JWT |
| Auth | `GET /api/auth/me` | Fetch current student & profile |
| Profile | `GET / PUT /api/profile` | View or update career goal, hours, style, self-ratings |
| Documents | `POST /api/documents/upload` | Validate, extract, chunk, and index PDF |
| Documents | `GET /api/documents`, `GET/DELETE /api/documents/{id}` | List, inspect, and delete private PDFs |
| Assistant | `POST /api/chat` | Grounded RAG query with citations |
| Assistant | `GET /api/conversations`, `GET/DELETE /api/conversations/{id}` | Manage conversation history |
| Agents | `POST /api/agents/run` | Execute LangGraph multi-agent workflow |
| Quizzes | `POST /api/quizzes/generate` | Generate validated MCQs |
| Quizzes | `POST /api/quizzes/{id}/submit`, `GET /api/quizzes/history` | Submit answers, grade, update skills |
| Skills & Careers | `GET /api/skills`, `GET /api/skills/gaps`, `GET /api/careers` | Skill taxonomy, ML gap analysis, career matching |
| Recommendations | `GET /api/recommendations`, `POST /api/recommendations/refresh`, `PATCH /api/recommendations/{id}/complete` | View, refresh, complete recommendations |
| Roadmap | `GET / POST /api/roadmap`, `PATCH /api/roadmap/topics/{id}` | Generate and update learning roadmap |
| Dashboard & PDF | `GET /api/dashboard/summary`, `GET /api/dashboard/analytics`, `GET /api/reports/{type}` | Real-data metrics, charts, and PDF exports |
