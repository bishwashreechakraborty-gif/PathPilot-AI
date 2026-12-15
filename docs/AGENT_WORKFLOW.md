# PathPilot AI — LangGraph Multi-Agent Workflow

## Architecture Diagram

```mermaid
flowchart TD
    REQ["POST /api/agents/run (Authenticated Student)"] --> CONV["Persist User Message to Conversation"]
    CONV --> COORD["1. Coordinator Agent (Gemini Classifier / Deterministic Fallback)"]
    COORD -->|academic_tutor| AT["2. Academic Tutor Agent (RAG Tool Only)"]
    COORD -->|skill_analysis| SA["3. Skill Analysis Agent (ML Gap Service Only)"]
    COORD -->|career_planning| CP["4. Career Planning Agent (Recommender Service Only)"]
    COORD -->|quiz_agent| QA["5. Quiz Agent (Validated Quiz Generator Only)"]
    COORD -->|progress_monitoring| PM["6. Progress Monitoring Agent (Read-Only Analytics Only)"]
    AT --> SAVE["Persist Assistant Message + Trace + Citations"]
    SA --> SAVE
    CP --> SAVE
    QA --> SAVE
    PM --> SAVE
```

## Agent Responsibilities & Guardrails
1. **Coordinator Agent:** Honors explicit user mode selection or classifies intent into one of the 5 specialist routes (`gemini_intent_classifier` when `GEMINI_API_KEY` is configured, else `deterministic_fallback`).
2. **Academic Tutor Agent:** Calls `run_rag_query` scoped strictly to `user_id` to produce cited answers from uploaded PDFs.
3. **Skill Analysis Agent:** Calls `compute_skill_gap_analysis` to retrieve deterministic proficiency and gap scores, optionally adding Gemini coaching interpretation.
4. **Career Planning Agent:** Calls `generate_personalized_recommendations` to summarize prerequisite-ordered next steps.
5. **Quiz Agent:** Invokes `generate_quiz_for_student` to build and validate a 4-question practice quiz saved to the student's account.
6. **Progress Monitoring Agent:** Aggregates stored `QuizAttempt`, `ProgressRecord`, and `LearningRoadmap` metrics and proposes schedule adjustments.

## Reliability & Safety Controls
- **Typed State:** `AgentState(TypedDict)` tracks `user_id`, `query`, `selected_agent`, `routing_method`, `citations`, `structured_data`, `trace`, `retries`, and `error`.
- **Bounded Retries & Timeouts:** `_run_with_retry` limits retries to `MAX_RETRIES = 2` and enforces `AGENT_TIMEOUT_SECONDS` (default `30s`) via `ThreadPoolExecutor`.
- **Tool Isolation:** Agents never receive raw SQLAlchemy write freedom; all DB interactions flow through validated Python domain services.
- **Persistence:** Every user query, specialist response, citation list, and execution `trace` is persisted in `conversations` and `messages` so history survives page refreshes.
