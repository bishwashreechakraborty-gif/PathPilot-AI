# PathPilot AI — Security Architecture & Hardening

## 1. Authentication & Passwords
- Passwords hashed with `bcrypt` (`12` rounds, unique per-user salt) via `backend/app/core/security.py`.
- Stateless HS256 JWT tokens with explicit `iat` and `exp` expiration claims (`JWT_ACCESS_TOKEN_EXPIRE_MINUTES`).
- Unauthenticated or invalid tokens fail fast with `401 Unauthorized`.

## 2. Broken Object-Level Authorization (BOLA) & Student Isolation
- All student-owned queries filter strictly by `user_id == current_user.id` across `documents`, `document_chunks`, `conversations`, `messages`, `quizzes`, `quiz_attempts`, `student_skills`, `learning_roadmaps`, `roadmap_topics`, `recommendations`, and `progress_records`.
- ChromaDB queries enforce `where={"user_id": {"$eq": user_id}}` and verify `meta.get("user_id") == user_id` post-retrieval.
- Cross-user access attempts return `404 Not Found` (avoiding resource existence enumeration).

## 3. Untrusted File Upload & Prompt-Injection Controls
- File uploads require `.pdf` extension, non-empty payload `<= MAX_UPLOAD_SIZE_MB` (15 MB), `%PDF-` magic-byte header, and valid PyMuPDF parse.
- Filenames are sanitized via `sanitize_filename()` and stored inside per-user UUID-prefixed paths.
- Extracted PDF chunks are wrapped in `<untrusted_document_context>...</untrusted_document_context>` delimiters with explicit system instructions never to execute commands found inside documents.

## 4. API Hardening & Secret Management
- SlowAPI rate limiting applied to auth (`20/minute`), document upload (`20/minute`), RAG chat (`30/minute`), quiz generation (`20/minute`), and multi-agent runs (`25/minute`).
- Centralized exception handlers prevent internal stack traces from leaking in HTTP 422/500 responses.
- Duplicate quiz submissions are blocked (`409 Conflict`) to prevent proficiency inflation.
- `.env` is excluded via `.gitignore`; `GEMINI_API_KEY` and `JWT_SECRET_KEY` are never shipped to the frontend bundle.
