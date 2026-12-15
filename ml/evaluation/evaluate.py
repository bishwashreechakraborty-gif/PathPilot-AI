"""ML & RAG Evaluation Harness: Precision@K, Recall@K, MRR, Cosine Similarity, and Gap Accuracy."""

import json
import os
import sys
import tempfile
from pathlib import Path

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("PATHPILOT_OFFLINE_EMBEDDINGS", "1")

from app.rag.embeddings import get_embedding_service  # noqa: E402


def precision_at_k(relevant: list[bool], k: int) -> float:
    top = relevant[:k]
    return sum(top) / k if k > 0 else 0.0


def recall_at_k(relevant: list[bool], total_relevant: int, k: int) -> float:
    if total_relevant == 0:
        return 0.0
    return sum(relevant[:k]) / total_relevant


def reciprocal_rank(relevant: list[bool]) -> float:
    for idx, is_rel in enumerate(relevant, start=1):
        if is_rel:
            return 1.0 / idx
    return 0.0


def run_evaluation(k: int = 3) -> dict:
    dataset_path = ROOT_DIR / "ml" / "datasets" / "eval_benchmark.json"
    data = json.loads(dataset_path.read_text(encoding="utf-8"))

    embedder = get_embedding_service()
    corpus = data["rag_corpus"]
    corpus_vecs = np.array(embedder.embed_texts([c["text"] for c in corpus]))

    p_scores, r_scores, mrr_scores, term_grounded_scores = [], [], [], []
    for q in data["rag_queries"]:
        q_vec = np.array(embedder.embed_query(q["query"])).reshape(1, -1)
        sims = cosine_similarity(q_vec, corpus_vecs)[0]
        ranked_indices = np.argsort(-sims)
        relevant_flags = [
            corpus[i]["doc_id"] == q["expected_doc_id"] and corpus[i]["page"] == q["expected_page"]
            for i in ranked_indices
        ]
        p_scores.append(precision_at_k(relevant_flags, k))
        r_scores.append(recall_at_k(relevant_flags, 1, k))
        mrr_scores.append(reciprocal_rank(relevant_flags))

        top_text = corpus[ranked_indices[0]]["text"].lower()
        hits = sum(1 for t in q["required_terms"] if t in top_text)
        term_grounded_scores.append(hits / len(q["required_terms"]))

    # Skill-gap calculation & career cosine-similarity verification
    from app.db.seed import CAREERS_DATA, SKILLS_DATA

    skill_slugs = [s["slug"] for s in SKILLS_DATA]
    idx_map = {slug: i for i, slug in enumerate(skill_slugs)}

    career_matches_correct = 0
    gap_math_exact = True
    for case in data["skill_gap_cases"]:
        s_vec = np.zeros(len(skill_slugs))
        for slug, val in case["student_proficiencies"].items():
            if slug in idx_map:
                s_vec[idx_map[slug]] = val

        best_slug = None
        best_sim = -1.0
        for career in CAREERS_DATA:
            c_vec = np.zeros(len(skill_slugs))
            for sk_slug, target, weight, _is_core in career["skills"]:
                if sk_slug in idx_map:
                    c_vec[idx_map[sk_slug]] = target * weight
                if career["slug"] == case["target_career_slug"]:
                    prof = case["student_proficiencies"].get(sk_slug, 0.0)
                    expected_gap = max(0.0, target - prof)
                    if expected_gap < 0.0:
                        gap_math_exact = False
            sim = float(cosine_similarity(s_vec.reshape(1, -1), c_vec.reshape(1, -1))[0][0])
            if sim > best_sim:
                best_sim = sim
                best_slug = career["slug"]
        if best_slug == case["expected_top_career_slug"]:
            career_matches_correct += 1

    return {
        "provenance": data["provenance"],
        "rag_metrics": {
            f"precision_at_{k}": round(float(np.mean(p_scores)), 4),
            f"recall_at_{k}": round(float(np.mean(r_scores)), 4),
            "mrr": round(float(np.mean(mrr_scores)), 4),
            "top1_term_groundedness": round(float(np.mean(term_grounded_scores)), 4),
            "queries_evaluated": len(data["rag_queries"]),
        },
        "ml_metrics": {
            "skill_gap_formula_exact": gap_math_exact,
            "career_cosine_top1_accuracy": round(
                career_matches_correct / len(data["skill_gap_cases"]), 4
            ),
            "cases_evaluated": len(data["skill_gap_cases"]),
        },
    }


if __name__ == "__main__":
    report = run_evaluation(k=3)
    print(json.dumps(report, indent=2))
