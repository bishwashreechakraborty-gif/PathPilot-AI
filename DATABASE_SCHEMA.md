# PathPilot AI — Database Schema Design

All relational tables reside in PostgreSQL (managed via SQLAlchemy 2.0 ORM and Alembic migrations). Vector embeddings are stored in ChromaDB with strict `student_id` ownership metadata.

## 1. Entity-Relationship Diagram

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
```

## 2. Table Specifications

### `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) / UUID | PK | Unique user identifier |
| `email` | String(255) | UNIQUE, NOT NULL, INDEX | Login email |
| `full_name` | String(150) | NOT NULL | Student display name |
| `hashed_password` | String(255) | NOT NULL | Bcrypt password hash |
| `role` | String(32) | NOT NULL, default `'student'` | Role (`student`, `admin`) |
| `is_active` | Boolean | NOT NULL, default `True` | Account status |
| `created_at` | DateTime(tz) | NOT NULL | Creation timestamp |
| `updated_at` | DateTime(tz) | NOT NULL | Last update timestamp |

### `student_profiles`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Profile ID |
| `user_id` | String(36) | FK -> `users.id`, UNIQUE, NOT NULL | Owning student |
| `target_career_id` | String(36) | FK -> `career_profiles.id`, NULLABLE | Selected career goal |
| `degree_program` | String(120) | default `'B.Tech CSE'` | Academic program |
| `current_semester` | Integer | default `5` | Semester/year |
| `weekly_study_hours` | Integer | NOT NULL, default `10` | Available hours/week |
| `learning_style` | String(50) | default `'balanced'` | `visual`, `hands_on`, `reading`, `balanced` |
| `preferred_difficulty` | String(32) | default `'intermediate'` | `beginner`, `intermediate`, `advanced` |
| `bio` | Text | NULLABLE | Career summary / interests |
| `onboarding_completed` | Boolean | NOT NULL, default `False` | Onboarding completion flag |
| `created_at` / `updated_at` | DateTime(tz) | NOT NULL | Timestamps |

### `career_profiles`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Career ID |
| `slug` | String(80) | UNIQUE, NOT NULL, INDEX | e.g., `software-engineer` |
| `name` | String(120) | UNIQUE, NOT NULL | Display name |
| `description` | Text | NOT NULL | Role overview |
| `avg_salary_band` | String(80) | NULLABLE | Indicative placement band |
| `key_focus_areas` | JSON | NOT NULL | List of focus areas |
| `created_at` | DateTime(tz) | NOT NULL | Timestamp |

### `skills`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Skill ID |
| `slug` | String(80) | UNIQUE, NOT NULL, INDEX | Canonical slug |
| `name` | String(120) | UNIQUE, NOT NULL | Skill name |
| `category` | String(80) | NOT NULL, INDEX | e.g. `Core CS`, `AI/ML`, `Backend`, `Security` |
| `description` | Text | NOT NULL | Skill summary |
| `prerequisite_skill_ids` | JSON | NOT NULL | List of prerequisite skill slugs/IDs |
| `default_study_hours` | Integer | NOT NULL, default `12` | Estimated hours to reach proficiency |

### `career_skills`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Association ID |
| `career_id` | String(36) | FK -> `career_profiles.id`, INDEX | Career profile |
| `skill_id` | String(36) | FK -> `skills.id`, INDEX | Required skill |
| `target_proficiency` | Float | NOT NULL | Required score (0–100) |
| `importance_weight` | Float | NOT NULL, default `1.0` | Weight in career matching |
| `is_core` | Boolean | NOT NULL, default `True` | Core vs elective |

### `student_skills`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Record ID |
| `user_id` | String(36) | FK -> `users.id`, INDEX | Student |
| `skill_id` | String(36) | FK -> `skills.id`, INDEX | Skill |
| `self_rating` | Float | NOT NULL, default `0.0` | Initial self-reported score (0–100) |
| `assessment_score` | Float | NOT NULL, default `0.0` | Empirical quiz/progress score (0–100) |
| `proficiency_score` | Float | NOT NULL, default `0.0` | Combined estimated proficiency (0–100) |
| `confidence` | Float | NOT NULL, default `0.0` | Assessment sample confidence (0–1) |
| `assessments_count` | Integer | NOT NULL, default `0` | Number of evaluations |
| `last_assessed_at` | DateTime(tz) | NULLABLE | Last assessment time |
| `updated_at` | DateTime(tz) | NOT NULL | Update timestamp |

### `documents`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Document ID |
| `user_id` | String(36) | FK -> `users.id`, INDEX, NOT NULL | Owner |
| `filename` | String(255) | NOT NULL | Original sanitized filename |
| `file_path` | String(500) | NOT NULL | Managed storage path |
| `file_size_bytes` | Integer | NOT NULL | File size |
| `page_count` | Integer | NOT NULL, default `0` | Extracted PDF pages |
| `chunk_count` | Integer | NOT NULL, default `0` | Indexed chunks |
| `subject_tag` | String(100) | NULLABLE | Subject/course tag |
| `status` | String(32) | NOT NULL, default `'processed'` | `processing`, `processed`, `failed` |
| `created_at` | DateTime(tz) | NOT NULL | Upload timestamp |

### `document_chunks`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | String(36) | PK | Chunk ID (matches ChromaDB ID) |
| `document_id` | String(36) | FK -> `documents.id` ON DELETE CASCADE, INDEX | Parent document |
| `user_id` | String(36) | FK -> `users.id`, INDEX | Owner (denormalized for fast isolation checks) |
| `chunk_index` | Integer | NOT NULL | Sequence index |
| `page_number` | Integer | NOT NULL | Source PDF page (1-indexed) |
| `token_estimate` | Integer | NOT NULL | Approximate token length |
| `content_preview` | String(300) | NOT NULL | Short preview snippet |
| `chroma_id` | String(100) | UNIQUE, NOT NULL | ChromaDB vector ID |

### `conversations` & `messages`
- `conversations`: `id`, `user_id` (FK), `title`, `agent_mode`, `created_at`, `updated_at`
- `messages`: `id`, `conversation_id` (FK CASCADE), `role` (`user`/`assistant`/`system`), `content` (Text), `agent_name`, `citations` (JSON), `trace` (JSON), `created_at`

### `quizzes`, `questions`, & `quiz_attempts`
- `quizzes`: `id`, `user_id` (FK), `document_id` (FK NULLABLE), `skill_id` (FK NULLABLE), `title`, `topic`, `difficulty`, `question_count`, `created_at`
- `questions`: `id`, `quiz_id` (FK CASCADE), `prompt`, `options` (JSON list of 4 strings), `correct_index` (Integer 0..3), `explanation`, `topic_tag`, `order_index`
- `quiz_attempts`: `id`, `quiz_id` (FK CASCADE), `user_id` (FK), `answers` (JSON), `score_percentage` (Float), `correct_count`, `total_questions`, `topic_breakdown` (JSON), `time_taken_seconds`, `submitted_at`

### `learning_roadmaps`, `roadmap_topics`, & `learning_resources`
- `learning_roadmaps`: `id`, `user_id` (FK), `career_id` (FK), `title`, `weekly_hours`, `target_weeks`, `progress_percentage`, `created_at`, `updated_at`
- `roadmap_topics`: `id`, `roadmap_id` (FK CASCADE), `skill_id` (FK), `title`, `description`, `week_number`, `order_index`, `estimated_hours`, `priority_score`, `status` (`pending`/`in_progress`/`completed`), `prerequisites` (JSON), `resources` (JSON), `completed_at`
- `learning_resources`: `id`, `skill_id` (FK), `title`, `resource_type` (`video`/`article`/`course`/`practice`/`docs`), `url`, `difficulty`, `estimated_hours`, `provider`

### `progress_records` & `recommendations`
- `progress_records`: `id`, `user_id` (FK), `activity_type` (`quiz`/`document`/`topic_completed`/`study_session`), `skill_id` (FK NULLABLE), `reference_id`, `hours_spent` (Float), `score_delta` (Float), `notes`, `recorded_at`
- `recommendations`: `id`, `user_id` (FK), `skill_id` (FK), `career_id` (FK), `priority_rank`, `priority_score`, `skill_gap`, `estimated_hours`, `reason`, `prerequisites` (JSON), `resources` (JSON), `status` (`active`/`completed`/`dismissed`), `created_at`
