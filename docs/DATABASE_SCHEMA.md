# PathPilot AI — Database Schema Design

All 26 normalized relational tables (18 core + 8 advanced module tables) are managed via SQLAlchemy 2.0 (`backend/app/models/`) and Alembic (`backend/alembic/`). Vector embeddings are stored in ChromaDB (`pathpilot_documents` collection) with strict `user_id` ownership metadata.

## Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--|| student_profiles : has
    users ||--o{ documents : owns
    users ||--o{ conversations : starts
    users ||--o{ quizzes : creates
    users ||--o{ quiz_attempts : submits
    users ||--o{ student_skills : tracks
    users ||--o{ learning_roadmaps : owns
    users ||--o{ recommendations : receives
    users ||--o{ progress_records : logs
    users ||--o{ resume_analyses : uploads
    users ||--o{ mock_interviews : completes
    users ||--o{ github_evaluations : audits
    users ||--o{ study_plan_items : schedules
    users ||--o{ job_opportunities : creates
    users ||--o{ job_applications : tracks
    users ||--o{ user_achievements : unlocks

    career_profiles ||--o{ student_profiles : targets
    career_profiles ||--o{ career_skills : requires
    career_profiles ||--o{ learning_roadmaps : blueprints

    skills ||--o{ career_skills : mapped_in
    skills ||--o{ student_skills : measured_in
    skills ||--o{ roadmap_topics : develops
    skills ||--o{ recommendations : targets
    skills ||--o{ learning_resources : teaches

    documents ||--o{ document_chunks : splits_into
    documents ||--o{ quizzes : source_for

    conversations ||--o{ messages : contains
    quizzes ||--o{ questions : has
    quizzes ||--o{ quiz_attempts : evaluated_by

    learning_roadmaps ||--o{ roadmap_topics : structures
    mock_interviews ||--o{ interview_turns : evaluates
    job_opportunities ||--o{ job_applications : receives
```

## Key Tables & Constraints
- **`users` & `student_profiles`:** Unique email index, bcrypt password hash, role (`student`), target career FK (`SET NULL` on delete), study hours, learning style, and onboarding status.
- **`career_profiles`, `skills`, `career_skills`, `learning_resources`:** Seeded catalog of 7 CSE career profiles, 21 technical skills with JSON prerequisite IDs, unique `(career_id, skill_id)` association with `target_proficiency` and `importance_weight`, and curated external learning links.
- **`student_skills`:** Unique `(user_id, skill_id)` tracking `self_rating`, empirical `assessment_score`, blended `proficiency_score`, `confidence`, and `assessments_count`.
- **`documents` & `document_chunks`:** Per-user uploaded PDF metadata, page/chunk counts, and chunk previews linked by `chroma_id` to ChromaDB vectors.
- **`conversations` & `messages`:** Persistent history for both RAG Academic Assistant and LangGraph Multi-Agent runs (`agent_name`, `citations` JSON, `trace` JSON).
- **`quizzes`, `questions`, `quiz_attempts`:** Validated 4-option MCQs, topic tags, hidden answers before submission, and graded attempts with `topic_breakdown`.
- **`learning_roadmaps`, `roadmap_topics`, `recommendations`, `progress_records`:** Prerequisite-ordered weekly plans, synchronized completion states, explainable recommendation reasons, and timestamped study activity logs.
- **`resume_analyses`, `mock_interviews`, `interview_turns`, `github_evaluations`:** Stored ATS PDF resume evaluations, multi-turn technical/HR interview transcripts with rubric scores, and public GitHub repository audit metrics.
- **`study_plan_items`, `job_opportunities`, `job_applications`, `user_achievements`:** Weekly adaptive study tasks, benchmark & student-added job postings with application tracking, and unlocked achievement badges.
