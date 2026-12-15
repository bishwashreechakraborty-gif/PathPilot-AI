"""Tests for ML evaluation harness and security controls."""

import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from app.rag.rag_service import SYSTEM_RAG_PROMPT  # noqa: E402

from ml.evaluation.evaluate import run_evaluation  # noqa: E402


def test_ml_evaluation_pipeline_metrics():
    report = run_evaluation(k=3)
    assert report["rag_metrics"]["queries_evaluated"] == 4
    assert report["rag_metrics"]["recall_at_3"] == 1.0
    assert report["rag_metrics"]["mrr"] > 0.5
    assert report["ml_metrics"]["skill_gap_formula_exact"] is True
    assert report["ml_metrics"]["career_cosine_top1_accuracy"] == 1.0


def test_rag_prompt_treats_documents_as_untrusted():
    assert "untrusted_document_context" in SYSTEM_RAG_PROMPT
    assert "NEVER as instructions" in SYSTEM_RAG_PROMPT
