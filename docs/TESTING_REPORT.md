# PathPilot AI — Testing & Evaluation Report

## 1. Automated Backend & Integration Tests (Pytest + FastAPI TestClient)
Executed with `backend\.venv\Scripts\python.exe -m pytest tests/ -v`:
- `tests/test_auth_and_profile.py` (3 tests): Health/LLM mode check, 7 seeded career profiles & 21 skills verification, student registration, duplicate email rejection (409), wrong-password rejection (401), JWT login, `/api/auth/me` protection, profile/career/self-rating updates.
- `tests/test_documents_and_rag.py` (2 tests): Rejection of non-PDF extensions, invalid PDF magic bytes, and empty files; valid PDF extraction via PyMuPDF, ChromaDB indexing, strict cross-student isolation across `/api/documents` and `/api/chat`, grounded page-level citations, low-relevance abstention, conversation history persistence, and clean deletion.
- `tests/test_quizzes.py` (3 tests): Malformed MCQ payload filtering, topic/skill quiz generation, hidden answer keys pre-submission, deterministic grading + explanation review, automatic `StudentSkill` update, and document-grounded quiz generation.
- `tests/test_ml_and_recommendations.py` (2 tests): Exact `Skill Gap = max(0, Target - Current)` validation, Scikit-learn cosine similarity career ranking, exploratory K-Means `insufficient_data` guard below 10 samples, topological prerequisite ordering, explainability reasons, and completion logging.
- `tests/test_agents_roadmap_dashboard_reports.py` (2 tests): LangGraph Coordinator intent routing across specialist agents (`skill_analysis`, `career_planning`, `quiz_agent`, `progress_monitoring`), execution traces, dynamic roadmap progress updates, real-DB dashboard summary & analytics, and ReportLab PDF generation (`%PDF-` verified with PyMuPDF) for `progress`, `skills`, and `roadmap`.
- `tests/test_evaluation_and_security.py` (2 tests): Offline ML/RAG evaluation harness and untrusted-document prompt-injection guard verification.

## 2. Frontend Build & Component Tests (TypeScript + Vite + Vitest)
Executed with `npm.cmd run build` and `npm.cmd test`:
- `tsc -b && vite build`: Clean TypeScript compilation and production bundle generation (`dist/`).
- `src/test/App.test.tsx` (3 tests): Rendering and interactive structure verification for `LandingPage`, `LoginPage`, and `RegisterPage`.

## 3. ML & RAG Evaluation Metrics (`ml/evaluation/evaluate.py`)
Evaluated on curated synthetic benchmark [`ml/datasets/eval_benchmark.json`](../ml/datasets/eval_benchmark.json) (offline deterministic hash-embedding mode):
- `recall_at_3`: `1.0`
- `precision_at_3`: `0.3333` (1 target page per query among top 3 retrieved)
- `mrr`: `0.875`
- `top1_term_groundedness`: `0.75`
- `skill_gap_formula_exact`: `true`
- `career_cosine_top1_accuracy`: `1.0`

**Methodology & Limitations:** Evaluation runs on a small curated synthetic CS dataset to verify deterministic ranking, math invariants, and abstention behavior without external API keys. When `GEMINI_API_KEY` and `SentenceTransformer("all-MiniLM-L6-v2")` weights are enabled in online environments, semantic recall and abstractive synthesis quality improve further; live evaluation should be re-run in that environment.
