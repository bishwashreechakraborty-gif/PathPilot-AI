# PathPilot AI — Project Plan

## 1. Executive Summary
**PathPilot AI** is an intelligent, AI-powered personalized learning and career readiness platform designed for Computer Science Engineering (CSE) and undergraduate students preparing for technical internships and software engineering / AI / ML placements. Unlike basic chatbots or static dashboards, PathPilot AI combines real relational persistence (PostgreSQL + Alembic), vector search (ChromaDB + Sentence Transformers), Retrieval-Augmented Generation (Gemini + LangChain), deterministic Machine Learning analytics (Scikit-learn, NumPy, Pandas), and a stateful multi-agent workflow (LangGraph) behind a modern React + TypeScript + Tailwind CSS web application.

## 2. Target Audience & Core Value Proposition
- **Primary Users:** CSE undergraduates, internship applicants, and placement candidates.
- **Core Capabilities:**
  1. Diagnose current technical proficiency through adaptive AI-generated quizzes.
  2. Analyze uploaded academic PDF notes with grounded RAG citations.
  3. Quantify career readiness and skill gaps against industry career profiles using ML (cosine similarity, content-based ranking, and exploratory K-Means clustering when sample thresholds are met).
  4. Generate explainable, prerequisite-ordered learning roadmaps and weekly targets.
  5. Orchestrate specialized AI agents (Coordinator, Academic Tutor, Skill Analysis, Career Planning, Quiz, Progress Monitoring) with strict tool boundaries.
  6. Export real-data-backed PDF progress, skill assessment, and roadmap reports.

## 3. Technology Stack
| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React | Fast SPA tooling, strict typing, responsive dark/light SaaS UI, interactive data visualizations |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic | High-performance async/sync REST APIs, automatic OpenAPI docs, clean schema validation |
| Relational DB | PostgreSQL 16 (SQLite fallback for isolated unit tests) | Normalized ACID persistence for users, skills, quizzes, roadmaps, and analytics |
| Vector DB | ChromaDB (`PersistentClient`) | Local persistent vector store with per-student metadata isolation |
| AI / LLM / RAG | Google Gemini API, LangChain, LangGraph, Sentence Transformers (`all-MiniLM-L6-v2`), PyMuPDF (`fitz`) | Grounded academic Q&A, quiz synthesis, controlled multi-agent workflows, fast local PDF parsing |
| Machine Learning | Scikit-learn, NumPy, Pandas | Cosine similarity career matching, skill-gap scoring, content-based topic ranking, exploratory K-Means |
| Security | JWT (`PyJWT` / `python-jose`), `pwdlib` / `passlib` (`bcrypt`), SlowAPI rate limiting, strict MIME/magic-byte PDF validation | Student isolation, safe untrusted-document handling, API key protection |
| Testing & QA | Pytest, FastAPI TestClient, Vitest, React Testing Library | Automated unit, integration, ML evaluation, and frontend component tests |
| Deployment | Docker, Docker Compose, Render Static Site (frontend) + Render Web Service & PostgreSQL (backend) | Reproducible local and Render cloud deployment |

## 4. Implementation Roadmap (Strict 16-Priority Order)
1. **Priority 1 — Planning & Architecture:** `PROJECT_PLAN.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `IMPLEMENTATION_CHECKLIST.md`.
2. **Priority 2 — Repository & Dev Environment:** Monorepo layout, Python `uv` environment, Node/Vite/Tailwind setup, `.env.example`, `.gitignore`, `LICENSE`.
3. **Priority 3 — Database & Backend Foundation:** FastAPI app factory, config management, SQLAlchemy models, Alembic migrations, career & skill seed data.
4. **Priority 4 — Auth & Student Profiles:** Registration, login, JWT auth, password hashing, profile & career goal management, onboarding data.
5. **Priority 5 — Frontend Foundation & Dashboard Layout:** Theme system (light/dark), responsive sidebar/topbar, landing, login, register, onboarding, and dashboard shell.
6. **Priority 6 — PDF Upload & Document Intelligence:** PyMuPDF extraction, text cleaning, overlapping chunking, Sentence-Transformers embeddings, ChromaDB storage, ownership isolation.
7. **Priority 7 — RAG Academic Assistant:** Query embedding, top-k retrieval with metadata filter, grounded Gemini prompting, citation extraction, multi-conversation history.
8. **Priority 8 — Diagnostic Quizzes & Assessments:** Document-based & topic-based MCQ generation, schema validation, scoring, explanations, attempt history.
9. **Priority 9 — ML Skill-Gap Analyzer:** Deterministic proficiency aggregation, `Skill Gap = max(0, Target - Current)`, cosine similarity career matching, weak-topic detection, optional K-Means clustering.
10. **Priority 10 — Personalized Recommendation Engine:** Explainable content-based topic recommendations, prerequisite ordering, study-hour budgeting, completion tracking, dynamic refresh.
11. **Priority 11 — Multi-Agent AI Architecture (LangGraph):** Coordinator + 5 specialist agents, bounded retries, deterministic service wrappers, structured state & logs.
12. **Priority 12 — Learning Roadmap & Progress Tracking:** Visual prerequisite roadmap, weekly targets, resource links, goal editing, dynamic status updates.
13. **Priority 13 — Analytics Dashboard & PDF Reporting:** Real-DB Recharts analytics, ReportLab/FPDF2 downloadable PDF reports (progress, skill summary, roadmap).
14. **Priority 14 — Security Hardening & Automated Testing:** Rate limiting, prompt-injection guards on PDFs, comprehensive Pytest + Vitest + ML evaluation suite.
15. **Priority 15 — Dockerization & Deployment Prep:** Multi-stage Dockerfiles, `docker-compose.yml` (Postgres + Backend + Frontend), healthchecks, startup scripts.
16. **Priority 16 — Documentation & Portfolio Polish:** `README.md`, `docs/` technical guides, API reference, demo script, verification screenshots/report.

## 5. Graceful Fallback & External Dependency Strategy
- **Gemini API:** Configured via `GEMINI_API_KEY` in `.env`. When absent (e.g., offline evaluation or CI), a clearly labeled `local_fallback` mode returns deterministic grounded extractions/templates rather than crashing, while never fabricating live LLM claims.
- **PostgreSQL:** Primary target via `DATABASE_URL`. For local quick-start or isolated unit tests without a running Postgres instance, configuration cleanly supports SQLite (`sqlite:///./data/pathpilot.db`) without changing application logic.
- **Sentence Transformers:** Uses `all-MiniLM-L6-v2` locally; includes a deterministic lightweight TF-IDF/hash-projection embedder fallback if offline model weights cannot be downloaded during isolated tests.
