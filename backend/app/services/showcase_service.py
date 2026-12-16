"""Technical Showcase Service: live architecture telemetry and ML/RAG evaluation metrics."""

import sys
from pathlib import Path

from app.core.config import get_settings
from app.models.career import CareerProfile, Skill
from app.models.document import DocumentChunk
from app.rag.embeddings import get_embedding_service
from sqlalchemy.orm import Session


def get_technical_showcase(db: Session) -> dict:
    settings = get_settings()
    embedder = get_embedding_service()

    root_dir = Path(__file__).resolve().parents[3]
    if str(root_dir) not in sys.path:
        sys.path.insert(0, str(root_dir))

    try:
        from ml.evaluation.evaluate import run_evaluation

        eval_report = run_evaluation(k=3)
    except ImportError:
        eval_report = {
            "status": "evaluation_module_not_mounted",
            "note": "Mount ml/ directory to run offline RAG/ML evaluation benchmarks.",
        }

    return {
        "platform": {
            "app_name": settings.APP_NAME,
            "llm_mode": "gemini_live" if settings.has_gemini_key else "local_fallback",
            "gemini_model": settings.GEMINI_MODEL,
            "embedding_model": settings.EMBEDDING_MODEL,
            "embedding_backend": embedder.backend_name,
            "database_dialect": db.bind.dialect.name if db.bind else "unknown",
            "careers_seeded": db.query(CareerProfile).count(),
            "skills_seeded": db.query(Skill).count(),
            "indexed_chunks_total": db.query(DocumentChunk).count(),
        },
        "architecture_pillars": [
            {
                "id": "rag",
                "title": "Grounded RAG Pipeline",
                "summary": "PyMuPDF page extraction -> RecursiveCharacterTextSplitter (700/120) -> 384-d embeddings -> ChromaDB tenant-filtered retrieval -> untrusted delimiters + abstention.",
                "components": ["pdf_processor.py", "embeddings.py", "vector_store.py", "rag_service.py"],
            },
            {
                "id": "agents",
                "title": "LangGraph 6-Agent StateGraph",
                "summary": "Coordinator routes requests across Academic Tutor, Skill Analysis, Career Planning, Quiz, and Progress Monitoring agents with bounded retries and timeouts.",
                "components": ["orchestrator.py", "agents.py"],
            },
            {
                "id": "ml_kg",
                "title": "Deterministic ML & Knowledge Graph",
                "summary": "Weighted skill-gap scoring, Scikit-learn cosine similarity career ranking, guarded K-Means, and NetworkX prerequisite graph centrality.",
                "components": ["skill_gap.py", "recommender.py", "knowledge_graph_service.py"],
            },
            {
                "id": "security",
                "title": "Multi-Tenant Security & BOLA Controls",
                "summary": "Bcrypt (12 rounds), HS256 JWT, SlowAPI rate limiting, strict user_id query/vector scoping, and %PDF- magic-byte validation.",
                "components": ["security.py", "rate_limit.py", "main.py"],
            },
        ],
        "evaluation_metrics": eval_report,
    }
