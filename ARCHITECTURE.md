# PathPilot AI — System Architecture

## 1. High-Level System Architecture

```mermaid
flowchart LR
    U["Student Browser (React + TypeScript + Tailwind + Recharts)"] -->|HTTPS / REST + JWT| API["FastAPI Backend Gateway"]
    API --> AUTH["Auth & Security Layer (JWT, bcrypt, Rate Limiter, Ownership Guard)"]
    API --> SVC["Deterministic Domain Services"]
    SVC --> DB[("PostgreSQL (SQLAlchemy + Alembic)")]
    SVC --> VDB[("ChromaDB Vector Store")]
    SVC --> ML["ML Engine (Scikit-learn, NumPy, Pandas)"]
    SVC --> RAG["RAG Pipeline (PyMuPDF, SentenceTransformers, LangChain)"]
    SVC --> AGT["LangGraph Multi-Agent Orchestrator"]
    RAG --> LLM["Google Gemini API"]
    AGT --> LLM
    AGT --> SVC
```

## 2. Monorepo Structure

```text
PathPilot AI/
├── backend/
│   ├── alembic/                 # Database migrations
│   ├── app/
│   │   ├── api/                 # Versioned FastAPI route modules (/api/...)
│   │   ├── core/                # Config, security, JWT, rate limiting, logging
│   │   ├── db/                  # Base, session, seeders
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic v2 request/response schemas
│   │   ├── services/            # Deterministic business logic & PDF/report services
│   │   ├── rag/                 # PDF extraction, chunking, embeddings, ChromaDB, RAG
│   │   ├── ml/                  # Skill gap calculator, career matcher, recommender, clustering
│   │   └── agents/              # LangGraph state machine & 6 specialized agents
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/                 # Typed Axios/Fetch API client with JWT refresh/interceptor
│   │   ├── components/          # Reusable UI primitives, charts, layout shells
│   │   ├── context/             # AuthContext, ThemeContext
│   │   ├── pages/               # 13 application pages
│   │   └── types/               # Shared TypeScript interfaces
│   ├── package.json
│   └── Dockerfile
├── ml/
│   ├── evaluation/              # Retrieval, groundedness, ranking, skill-gap evaluation scripts
│   └── datasets/                # Curated evaluation datasets with documented provenance
├── docs/                        # Technical architecture, RAG, ML, agent, API, demo docs
├── scripts/                     # Seed, dev startup, verification scripts
├── tests/                       # Backend pytest, integration, ML, and E2E verification tests
├── docker-compose.yml
├── .env.example
├── .gitignore
├── PROJECT_PLAN.md
├── ARCHITECTURE.md
├── DATABASE_SCHEMA.md
├── IMPLEMENTATION_CHECKLIST.md
├── README.md
└── LICENSE
```

## 3. Core Subsystems

### 3.1 Security & Student Isolation Boundary
- Every protected endpoint resolves `current_user` from a signed HS256 JWT (`Authorization: Bearer <token>`).
- All database queries for documents, conversations, quiz attempts, skills, roadmaps, and recommendations filter strictly by `student_id == current_user.id`.
- ChromaDB vector queries always enforce `where={"student_id": str(current_user.id)}` (and optional `document_id`), preventing cross-student retrieval.
- Uploaded PDFs undergo: extension check, `%PDF-` magic-byte verification, file size cap (default 15 MB), and PyMuPDF structural validation.
- Retrieved PDF text is wrapped in explicit untrusted-data delimiters inside LLM prompts so embedded prompt injections cannot override system instructions.

### 3.2 RAG Academic Assistant Pipeline
1. **Ingestion:** PDF bytes -> PyMuPDF (`fitz`) page-by-page text extraction -> whitespace/control-char normalization -> recursive character chunking (configurable `chunk_size=700`, `chunk_overlap=120`) preserving `page_number`, `document_id`, `filename`, `student_id`.
2. **Embedding & Storage:** Sentence Transformers (`all-MiniLM-L6-v2`) produces 384-d embeddings stored in ChromaDB (`documents_chunks` collection) alongside SQL metadata in `document_chunks`.
3. **Retrieval & Grounding:** Query -> embedding -> ChromaDB top-k similarity search (filtered by `student_id`, optionally scoped to selected `document_id`s) -> distance threshold filter -> ranked context assembly -> Gemini LLM synthesis with strict citation instructions -> persisted `messages` with JSON `citations` (`document_id`, `filename`, `page_number`, `snippet`, `score`).
4. **Refusal / Low-Context Handling:** If no chunks pass the similarity threshold, the system informs the student that uploaded notes lack sufficient relevant context instead of hallucinating.

### 3.3 Machine Learning Skill-Gap & Recommendation Engine
- **Rule-Based / Deterministic Proficiency Estimation:**
  Combines quiz performance (weighted by difficulty: beginner=0.8, intermediate=1.0, advanced=1.2 and recency decay), completed roadmap topics, and self-reported baseline (capped so assessments dominate over time).
- **Skill-Gap Calculation:**
  $$\text{Skill Gap}_i = \max(0, \text{Target Proficiency}_i - \text{Student Proficiency}_i)$$
- **Cosine Similarity Career Matching (Scikit-learn):**
  Builds aligned skill vectors $v_{\text{student}}$ and $v_{\text{career}}$ over the canonical `skills` taxonomy and computes cosine similarity to rank all 7 career profiles (`Software Engineer`, `Data Scientist`, `Machine Learning Engineer`, `AI Engineer`, `Backend Developer`, `Frontend Developer`, `Cybersecurity Analyst`).
- **Content-Based Topic Recommendation:**
  Scores candidate skills/topics using weighted gap magnitude, career importance weight, prerequisite readiness (unmet prerequisites lower immediate rank or surface prerequisites first), and student learning preferences/weekly study hours. Returns an explicit human-readable explanation for every recommendation.
- **Exploratory K-Means Segmentation:**
  Only executes when stored student feature vectors reach a configurable minimum sample threshold (`min_samples >= 10`); otherwise returns an explicit `insufficient_data` status rather than fabricating clusters.

### 3.4 LangGraph Multi-Agent Orchestration
```mermaid
flowchart TD
    IN["User Request + Authenticated Student Context"] --> COORD["1. Coordinator Agent (Intent & Route Selection)"]
    COORD -->|academic_qa| TUTOR["2. Academic Tutor Agent (RAG Tool)"]
    COORD -->|skill_analysis| SKILL["3. Skill Analysis Agent (ML Gap Service)"]
    COORD -->|career_plan| CAREER["4. Career Planning Agent (Recommender + Roadmap Service)"]
    COORD -->|quiz| QUIZ["5. Quiz Agent (Quiz Generator & Evaluator)"]
    COORD -->|progress_review| PROG["6. Progress Monitoring Agent (Analytics & Adjustment Service)"]
    TUTOR --> OUT["Structured Response + Trace Metadata"]
    SKILL --> OUT
    CAREER --> OUT
    QUIZ --> OUT
    PROG --> OUT
```
- **Control & Safety Rules:**
  - Agents never receive raw SQL/ORM sessions; they invoke read-only or validated service tools scoped to `student_id`.
  - Bounded retries (`max_retries=2`), execution step cap, structured `AgentState` (`TypedDict`), and per-step execution logging (`agent_trace`).
  - Deterministic Python services compute all scores, gaps, and database writes; Gemini reasoning is reserved for synthesis, tutoring, question authoring, and coaching commentary.

### 3.5 Reporting Engine
- Generates downloadable PDF reports using `reportlab` from live PostgreSQL records:
  - Learning Progress & Analytics Report
  - Skill Assessment & Gap Report
  - Personalized Career Roadmap Report
