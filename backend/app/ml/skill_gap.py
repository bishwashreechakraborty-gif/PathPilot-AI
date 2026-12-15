"""ML Skill-Gap Analyzer: deterministic gap scoring, cosine similarity career matching, exploratory K-Means."""

import numpy as np
from app.models.career import CareerProfile, CareerSkill, Skill, StudentSkill
from app.models.user import StudentProfile
from sklearn.cluster import KMeans
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session, joinedload

MIN_CLUSTER_SAMPLES = 10


def get_student_skill_map(db: Session, user_id: str) -> dict[str, StudentSkill]:
    rows = db.query(StudentSkill).filter(StudentSkill.user_id == user_id).all()
    return {r.skill_id: r for r in rows}


def compute_skill_gap_analysis(
    db: Session,
    user_id: str,
    career_id: str | None = None,
) -> dict:
    """Compute rule-based skill gaps, cosine-similarity career matches, and optional K-Means clustering."""
    all_skills = db.query(Skill).order_by(Skill.name).all()
    skill_index = {s.id: idx for idx, s in enumerate(all_skills)}

    all_careers = (
        db.query(CareerProfile)
        .options(joinedload(CareerProfile.career_skills).joinedload(CareerSkill.skill))
        .order_by(CareerProfile.name)
        .all()
    )
    if not all_careers:
        raise ValueError("No career profiles seeded in database")

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    selected_career = None
    if career_id:
        selected_career = next((c for c in all_careers if c.id == career_id), None)
    if not selected_career and profile and profile.target_career_id:
        selected_career = next((c for c in all_careers if c.id == profile.target_career_id), None)
    if not selected_career:
        selected_career = all_careers[0]

    student_skills = get_student_skill_map(db, user_id)

    # Build normalized student proficiency vector across canonical skills taxonomy
    student_vec = np.zeros(len(all_skills), dtype=np.float64)
    for sk_id, idx in skill_index.items():
        if sk_id in student_skills:
            student_vec[idx] = student_skills[sk_id].proficiency_score

    # 1. Exact Skill Gap calculation for selected career
    gaps: list[dict] = []
    weighted_achieved = 0.0
    weighted_target = 0.0

    for cs in selected_career.career_skills:
        st_rec = student_skills.get(cs.skill_id)
        prof = float(st_rec.proficiency_score) if st_rec else 0.0
        target = float(cs.target_proficiency)
        gap = max(0.0, round(target - prof, 2))
        priority_score = round((gap / max(target, 1.0)) * cs.importance_weight * (1.2 if cs.is_core else 1.0) * 100.0, 2)

        if gap <= 5.0:
            status_label = "mastered"
        elif gap <= 25.0:
            status_label = "developing"
        else:
            status_label = "critical_gap"

        weighted_achieved += min(prof, target) * cs.importance_weight
        weighted_target += target * cs.importance_weight

        gaps.append(
            {
                "skill_id": cs.skill_id,
                "skill_slug": cs.skill.slug,
                "skill_name": cs.skill.name,
                "category": cs.skill.category,
                "target_proficiency": target,
                "student_proficiency": round(prof, 2),
                "skill_gap": gap,
                "importance_weight": cs.importance_weight,
                "priority_score": priority_score,
                "is_core": cs.is_core,
                "status": status_label,
            }
        )

    gaps.sort(key=lambda g: g["priority_score"], reverse=True)
    readiness = round((weighted_achieved / weighted_target) * 100.0, 2) if weighted_target > 0 else 0.0
    weak_topics = [g for g in gaps if g["skill_gap"] > 10.0][:5]

    # 2. Cosine Similarity Career Matching (Scikit-learn)
    career_matches: list[dict] = []
    student_norm = np.linalg.norm(student_vec)

    for career in all_careers:
        career_vec = np.zeros(len(all_skills), dtype=np.float64)
        c_achieved = 0.0
        c_target = 0.0
        for cs in career.career_skills:
            idx = skill_index.get(cs.skill_id)
            if idx is not None:
                career_vec[idx] = cs.target_proficiency * cs.importance_weight
            st_rec = student_skills.get(cs.skill_id)
            prof = float(st_rec.proficiency_score) if st_rec else 0.0
            c_achieved += min(prof, cs.target_proficiency) * cs.importance_weight
            c_target += cs.target_proficiency * cs.importance_weight

        if student_norm > 0 and np.linalg.norm(career_vec) > 0:
            sim = float(cosine_similarity(student_vec.reshape(1, -1), career_vec.reshape(1, -1))[0][0])
        else:
            sim = 0.0

        c_readiness = round((c_achieved / c_target) * 100.0, 2) if c_target > 0 else 0.0
        career_matches.append(
            {
                "career_id": career.id,
                "career_slug": career.slug,
                "career_name": career.name,
                "cosine_similarity": round(max(0.0, min(1.0, sim)), 4),
                "readiness_score": c_readiness,
            }
        )

    career_matches.sort(key=lambda m: (m["cosine_similarity"], m["readiness_score"]), reverse=True)

    # 3. Exploratory K-Means Student Segmentation (only when sufficient real samples exist)
    clustering = _exploratory_kmeans(db, user_id, all_skills, skill_index)

    return {
        "career_id": selected_career.id,
        "career_name": selected_career.name,
        "readiness_percentage": readiness,
        "gaps": gaps,
        "weak_topics": weak_topics,
        "career_matches": career_matches,
        "exploratory_clustering": clustering,
    }


def _exploratory_kmeans(
    db: Session,
    user_id: str,
    all_skills: list[Skill],
    skill_index: dict[str, int],
) -> dict:
    """Run K-Means only when >= MIN_CLUSTER_SAMPLES real students have skill vectors."""
    all_rows = db.query(StudentSkill).all()
    by_user: dict[str, np.ndarray] = {}
    for row in all_rows:
        vec = by_user.setdefault(row.user_id, np.zeros(len(all_skills), dtype=np.float64))
        idx = skill_index.get(row.skill_id)
        if idx is not None:
            vec[idx] = row.proficiency_score

    sample_count = len(by_user)
    if sample_count < MIN_CLUSTER_SAMPLES or user_id not in by_user:
        return {
            "status": "insufficient_data",
            "message": (
                f"Exploratory K-Means segmentation requires at least {MIN_CLUSTER_SAMPLES} students "
                f"with assessed skill profiles (currently {sample_count})."
            ),
            "sample_count": sample_count,
            "cluster_id": None,
            "cluster_label": None,
        }

    user_ids = list(by_user.keys())
    matrix = np.vstack([by_user[uid] for uid in user_ids])
    k = min(3, sample_count)
    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = kmeans.fit_predict(matrix)
    my_idx = user_ids.index(user_id)
    my_cluster = int(labels[my_idx])

    # Label cluster by mean proficiency of its centroid
    centroid_means = [(cid, float(np.mean(kmeans.cluster_centers_[cid]))) for cid in range(k)]
    centroid_means.sort(key=lambda x: x[1])
    rank_labels = ["Foundation Builder", "Developing Practitioner", "Placement Ready"]
    label_map = {cid: rank_labels[min(i, len(rank_labels) - 1)] for i, (cid, _) in enumerate(centroid_means)}

    return {
        "status": "active",
        "message": f"Exploratory K-Means grouped {sample_count} student profiles into {k} proficiency cohorts.",
        "sample_count": sample_count,
        "cluster_id": my_cluster,
        "cluster_label": label_map.get(my_cluster, f"Cohort {my_cluster}"),
    }
