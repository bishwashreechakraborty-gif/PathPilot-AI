# PathPilot AI — REST API Reference

Base URL: `/api` (Interactive OpenAPI docs available at `/docs` when backend is running).
Protected endpoints require `Authorization: Bearer <jwt_access_token>`.

## 1. System
- `GET /api/health` — Returns service health, database connectivity (`SELECT 1`), environment, and active LLM mode (`gemini_live` or `local_fallback`).

## 2. Authentication & Profile
- `POST /api/auth/register` — Register student account (`201 Created`, rate-limited `20/minute`).
- `POST /api/auth/login` — Authenticate and receive JWT (`200 OK`, rate-limited `20/minute`).
- `GET /api/auth/me` — Return authenticated user & `StudentProfile`.
- `GET /api/profile` — Fetch student profile.
- `PUT /api/profile` — Update name, target career, weekly hours, learning style, preferred difficulty, onboarding status, and skill self-ratings.

## 3. Document Intelligence
- `POST /api/documents/upload` — Upload `.pdf` (`<= 15 MB`, `%PDF-` magic bytes verified), extract text via PyMuPDF, chunk, embed, and store in ChromaDB (`201 Created`, rate-limited `20/minute`).
- `GET /api/documents?limit=50&offset=0` — List documents owned by the authenticated student.
- `GET /api/documents/{document_id}` — Inspect document metadata and extracted chunk previews.
- `DELETE /api/documents/{document_id}` — Delete DB rows, disk PDF, and ChromaDB embeddings (`204 No Content`).

## 4. RAG Academic Assistant & Multi-Agent System
- `POST /api/chat` — Grounded RAG query (`question`, optional `conversation_id`, `document_ids`, `top_k`, `min_score`). Returns answer, page-level `citations`, `grounded` flag, and `retrieval_debug` (`30/minute`).
- `POST /api/agents/run` — Execute LangGraph multi-agent workflow (`query`, `mode`, optional `conversation_id`). Persists turn into `conversations`/`messages` and returns `selected_agent`, `routing_method`, `trace`, and `structured_data` (`25/minute`).
- `GET /api/conversations?limit=50&offset=0` — List saved RAG & multi-agent conversations.
- `GET /api/conversations/{conversation_id}` — Retrieve full message history for an owned conversation.
- `DELETE /api/conversations/{conversation_id}` — Delete an owned conversation (`204 No Content`).

## 5. Quizzes & Assessments
- `POST /api/quizzes/generate` — Generate validated MCQs (`topic`, optional `document_id`, `skill_id`, `difficulty`, `num_questions` 3–15; `20/minute`). Omits `correct_index` from response.
- `GET /api/quizzes/{quiz_id}` — Fetch owned quiz questions.
- `POST /api/quizzes/{quiz_id}/submit` — Grade answers once (`409 Conflict` on duplicate submission), update `StudentSkill`, log `ProgressRecord`, refresh recommendations, and return `topic_feedback` + explanations.
- `GET /api/quizzes/history?limit=50&offset=0` — List past graded quiz attempts.

## 6. Skills, Careers, ML Gaps & Recommendations
- `GET /api/skills` — List all 21 skills merged with the student's current ratings/proficiency.
- `GET /api/skills/gaps?career_id=...` — Compute skill gaps, readiness %, weak topics, cosine-similarity career matches, and exploratory K-Means status.
- `GET /api/careers` — List all 7 career profiles with required skills and readiness match scores.
- `GET /api/recommendations` — Get explainable, prerequisite-ordered recommendations.
- `POST /api/recommendations/refresh` — Recalculate active recommendations.
- `PATCH /api/recommendations/{recommendation_id}/complete` — Idempotently complete a recommendation and synchronize matching `RoadmapTopic` items.

## 7. Roadmap, Dashboard & PDF Reports
- `GET /api/roadmap` — Get active learning roadmap (auto-creates if none exists).
- `POST /api/roadmap` — Generate/rebuild roadmap (`target_career_id`, `weekly_hours`) preserving completed skills.
- `PATCH /api/roadmap/topics/{topic_id}` — Update topic status (`pending`/`in_progress`/`completed`), recalculate `progress_percentage`, and sync matching recommendations.
- `GET /api/dashboard/summary` — Real-DB KPIs, top gaps, upcoming targets, and recommendations.
- `GET /api/dashboard/analytics` — Quiz score trend, skill breakdown, weekly study hours, and topic completion counts.
- `GET /api/reports/{report_type}` — Download ReportLab PDF (`progress`, `skills`, or `roadmap`).

## 8. Career Readiness, Resumes & Interviews
- `GET /api/readiness` — Compute weighted 4-dimension Career Readiness Intelligence score (`skills`, `aptitude`, `projects`, `interviews`) with evidence and weaknesses.
- `POST /api/resumes/analyze` — Upload PDF resume (`<= 10 MB`, optional `job_description`), extract sections/skills, calculate ATS keyword alignment, and store analysis (`15/minute`).
- `GET /api/resumes` & `DELETE /api/resumes/{resume_id}` — List or delete owned resume analyses.
- `POST /api/interviews/start` — Start a role-specific `technical`, `hr`, or `mixed` mock interview session (`20/minute`).
- `GET /api/interviews`, `GET /api/interviews/{interview_id}`, & `POST /api/interviews/{interview_id}/turns/{turn_id}/answer` — Retrieve interview history and submit answers for rubric evaluation (`30/minute`).

## 9. GitHub Portfolio, Adaptive Planner, Jobs, Knowledge Graph & Showcase
- `POST /api/github/evaluate` & `GET /api/github/history` — Inspect real public GitHub repositories via GitHub REST API (supports transient `X-GitHub-Token` header; never persisted) (`10/minute`).
- `GET /api/planner`, `POST /api/planner/generate`, & `PATCH /api/planner/items/{item_id}` — Generate or toggle completion on weekly adaptive study tasks.
- `GET /api/jobs`, `POST /api/jobs`, `DELETE /api/jobs/{job_id}`, & `POST /api/jobs/{job_id}/apply` — Score skill alignment against career benchmarks and student-saved job postings, and track application statuses.
- `GET /api/knowledge-graph` — Build a NetworkX directed graph across careers, skills, prerequisites, resources, and GitHub projects with shortest-path priority recommendations.
- `GET /api/achievements` — Calculate real timestamped learning streaks, XP points, and unlock status for 8 achievement badges.
- `GET /api/showcase` — Inspect live backend configuration, architecture pillars, and ML/RAG benchmark metrics.
