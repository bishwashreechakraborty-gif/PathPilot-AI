# PathPilot AI — AI & Machine Learning Design

## 1. Retrieval-Augmented Generation (RAG) Pipeline

```mermaid
flowchart LR
    PDF["Uploaded PDF"] --> VAL["Validate Ext, Size <=15MB, %PDF- Bytes"]
    VAL --> EXT["PyMuPDF Page-by-Page Text Extraction"]
    EXT --> CHK["RecursiveCharacterTextSplitter (700 chars, 120 overlap)"]
    CHK --> EMB["SentenceTransformers all-MiniLM-L6-v2 (or 384-d Hash Fallback)"]
    EMB --> CHROMA[("ChromaDB (user_id Metadata Filter)")]
    Q["Student Question"] --> QEMB["Query Embedding"]
    QEMB --> RET["Cosine Top-K Retrieval (user_id scoped)"]
    CHROMA --> RET
    RET --> FLT["Threshold Filter + Keyword Safeguard"]
    FLT -->|Relevant Chunks Found| PROMPT["Untrusted Context Delimiter + Gemini / Fallback Synthesis"]
    FLT -->|No Relevant Context| ABSTAIN["Explicit Insufficient-Context Response"]
    PROMPT --> CITE["Answer + Filename & Page Citations + Retrieval Debug"]
```

## 2. Deterministic ML Skill-Gap & Career Matching (`backend/app/ml/skill_gap.py`)
We strictly separate **deterministic rule-based scoring** from **ML vector similarity** and **LLM commentary**:
- **Proficiency Calibration:** Before diagnostic quizzes, student proficiency uses capped self-rating (`min(self_rating, 85.0)`). After quiz assessments (weighted by `beginner=0.85`, `intermediate=1.0`, `advanced=1.15`), proficiency blends empirical assessment score (`80%`) with self-rating (`20%`).
- **Skill Gap Formula:**
  $$\text{Skill Gap}_i = \max(0, \text{Target Proficiency}_i - \text{Student Proficiency}_i)$$
- **Priority Scoring:**
  $$\text{Priority Score}_i = \left(\frac{\text{Skill Gap}_i}{\max(\text{Target}_i, 1)}\right) \times \text{Importance Weight}_i \times (1.2 \text{ if core else } 1.0) \times 100$$
- **Cosine Similarity Career Matching:** Constructs aligned 21-dimensional vectors $v_{\text{student}}$ and $v_{\text{career}}$ over the canonical skill taxonomy and ranks all 7 career profiles via `sklearn.metrics.pairwise.cosine_similarity`.
- **Exploratory K-Means Guard:** `KMeans(n_clusters=min(3, n))` only executes when `n >= 10` real student profiles have assessed skill vectors; otherwise it returns `status: "insufficient_data"` without fabricating synthetic users.

## 3. Content-Based Recommendation Engine (`backend/app/ml/recommender.py`)
1. Filters actionable skill gaps (`> 3.0%`).
2. Performs topological prerequisite sorting (`_topological_prerequisite_sort`) so foundational skills (e.g., Python) appear before dependent skills (e.g., Deep Learning).
3. Ranks learning resources per skill by matching `learning_style` (`visual`, `hands_on`, `reading`, `balanced`) and `preferred_difficulty`.
4. Computes estimated study hours proportional to gap magnitude and generates a plain-English `reason` string explaining every recommendation.

## 4. Offline Evaluation (`ml/evaluation/evaluate.py`)
Evaluated against the provenance-documented synthetic benchmark [`ml/datasets/eval_benchmark.json`](../ml/datasets/eval_benchmark.json) (offline deterministic hash-embedding mode):
- `recall_at_3`: `1.0`
- `precision_at_3`: `0.3333`
- `mrr`: `0.875`
- `top1_term_groundedness`: `0.75`
- `skill_gap_formula_exact`: `true`
- `career_cosine_top1_accuracy`: `1.0`

## 5. Knowledge Graph & Career Readiness Intelligence
- **NetworkX Knowledge Graph (`backend/app/services/knowledge_graph_service.py`):** Builds a directed graph (`networkx.DiGraph`) connecting `career`, `skill`, `resource`, and analyzed GitHub `project` nodes via `required_for`, `prerequisite_of`, `teaches`, and `demonstrates` edges. Priority unlocks are ranked deterministically using `skill_gap * (1 + 0.25 * downstream_unlocks) / shortest_path_length`.
- **Composite Readiness Engine (`backend/app/services/readiness_service.py`):** Evaluates 4 weighted evidence dimensions (`40%` Skills, `25%` Quiz Aptitude, `20%` Projects/GitHub & Resume ATS, `15%` Mock Interviews) with explicit evaluation flags so missing evidence is transparently flagged rather than fabricated.
