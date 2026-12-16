# PathPilot AI — Testing & Quality Assurance Guide

## 1. Running Backend Linter & Tests
```powershell
backend\.venv\Scripts\ruff.exe check backend/app tests --config backend/pyproject.toml
backend\.venv\Scripts\python.exe -m pytest tests/ -v
```

### Backend Coverage Areas
- **Auth & Profiles (`test_auth_and_profile.py`):** Registration, duplicate email rejection (`409`), invalid login (`401`), protected `/api/auth/me`, seeded career/skill catalog (`7` careers, `21` skills), profile & self-rating persistence.
- **Document Intelligence & RAG (`test_documents_and_rag.py`):** Invalid extension/empty/non-PDF header rejection (`400`), PyMuPDF extraction, cross-student isolation across documents and ChromaDB queries, grounded page citations, low-relevance abstention, conversation history, and full deletion.
- **Quizzes (`test_quizzes.py` & `test_upgrades_and_bola.py`):** Malformed question filtering, hidden answer keys before submission, document-grounded quiz generation, grading + `StudentSkill` calibration, and duplicate submission prevention (`409 Conflict`).
- **ML & Recommendations (`test_ml_and_recommendations.py`):** `Skill Gap = max(0, Target - Current)` verification, Scikit-learn cosine similarity ranking, K-Means `< 10` sample guard, topological prerequisite ordering, and recommendation completion.
- **LangGraph, Roadmap, Reports & BOLA (`test_agents_roadmap_dashboard_reports.py`, `test_upgrades_and_bola.py`):** Coordinator routing, multi-agent DB persistence & follow-up, bidirectional Recommendation <-> Roadmap synchronization, real-DB dashboard metrics, ReportLab PDF validation, cross-user BOLA (`404`) checks, and pagination.
- **ML Evaluation (`test_evaluation_and_security.py`, `ml/evaluation/evaluate.py`):** `Precision@K`, `Recall@K`, `MRR`, term groundedness, and untrusted-context prompt-injection guard check.
- **Advanced Modules & BOLA (`test_advanced_modules.py`):** Career Readiness dimensions, Resume PDF extraction/ATS matching/isolation, Mock Interview turn evaluation & completion/isolation, GitHub Portfolio Evaluator (mocked `httpx.Client` including 404 handling), Adaptive Study Planner, Smart Job Matcher & tracker, NetworkX Knowledge Graph nodes/edges/unlocks, Achievements/Streaks, and Technical Showcase telemetry.

## 2. Running Frontend Build & Component Tests
```powershell
cd frontend
npm run build
npm test
```

### Frontend Coverage Areas (`frontend/src/test/App.test.tsx`)
- `LandingPage`, `LoginPage`, and `RegisterPage` rendering, Warm Botanical theme toggle/persistence, & controls.
- `DashboardPage` live summary KPI rendering.
- `DocumentsPage` document listing, chunk preview modal, and delete confirmation dialog.
- `SettingsPage` rendering all 21 skills and real-time search filtering.
- `QuizzesPage` MCQ generation, selection, submission, and score/explanation rendering.
- Advanced module pages (`ReadinessPage`, `AchievementsPage`, `ShowcasePage`, `ResumeAnalyzerPage`, `MockInterviewPage`, `GitHubEvaluatorPage`, `PlannerPage`, `JobMatcherPage`, and `KnowledgeGraphPage`) live API response rendering.
