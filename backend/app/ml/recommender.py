"""Explainable content-based personalized learning recommendation engine."""

from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.career import Skill
from app.models.roadmap import ProgressRecord, Recommendation
from app.models.user import StudentProfile
from sqlalchemy.orm import Session, joinedload


def _topological_prerequisite_sort(
    candidate_gaps: list[dict],
    skills_by_id: dict[str, Skill],
) -> list[dict]:
    """Order candidate skills so unmet prerequisites appear before dependent skills."""
    gap_map = {g["skill_id"]: g for g in candidate_gaps}
    ordered: list[dict] = []
    visited: set[str] = set()

    def visit(skill_id: str):
        if skill_id in visited or skill_id not in gap_map:
            return
        visited.add(skill_id)
        skill = skills_by_id.get(skill_id)
        if skill:
            for prereq_id in skill.prerequisite_skill_ids:
                if prereq_id in gap_map:
                    visit(prereq_id)
        ordered.append(gap_map[skill_id])

    # Visit highest priority gaps first while pulling prerequisites ahead of them
    for item in sorted(candidate_gaps, key=lambda x: x["priority_score"], reverse=True):
        visit(item["skill_id"])

    return ordered


def generate_personalized_recommendations(
    db: Session,
    user_id: str,
    refresh_existing: bool = True,
) -> list[Recommendation]:
    """Generate and persist explainable learning recommendations from gaps & preferences."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    weekly_hours = profile.weekly_study_hours if profile else 10
    learning_style = profile.learning_style if profile else "balanced"
    pref_diff = profile.preferred_difficulty if profile else "intermediate"

    analysis = compute_skill_gap_analysis(db, user_id)
    career_id = analysis["career_id"]
    career_name = analysis["career_name"]

    skills_by_id = {
        s.id: s
        for s in db.query(Skill).options(joinedload(Skill.resources)).all()
    }

    # Filter actionable skill gaps (> 3 points)
    actionable = [g for g in analysis["gaps"] if g["skill_gap"] > 3.0]
    if not actionable:
        actionable = analysis["gaps"][:4]

    ordered_gaps = _topological_prerequisite_sort(actionable, skills_by_id)

    if refresh_existing:
        db.query(Recommendation).filter(
            Recommendation.user_id == user_id,
            Recommendation.status == "active",
        ).delete()

    created: list[Recommendation] = []
    for rank, gap_item in enumerate(ordered_gaps[:8], start=1):
        skill = skills_by_id.get(gap_item["skill_id"])
        if not skill:
            continue

        # Estimate study hours proportional to gap fraction
        gap_ratio = max(0.25, min(1.0, gap_item["skill_gap"] / max(gap_item["target_proficiency"], 1.0)))
        est_hours = round(max(2.0, skill.default_study_hours * gap_ratio), 1)
        est_weeks = max(1, round(est_hours / max(weekly_hours, 1), 1))

        prereq_names = [
            skills_by_id[pid].name
            for pid in skill.prerequisite_skill_ids
            if pid in skills_by_id
        ]

        # Match resources to student preferences (content-based filtering)
        style_pref_map = {
            "visual": {"video", "course"},
            "hands_on": {"practice", "course"},
            "reading": {"docs", "article"},
            "balanced": {"docs", "course", "practice", "video", "article"},
        }
        preferred_types = style_pref_map.get(learning_style, set())
        sorted_resources = sorted(
            skill.resources,
            key=lambda r: (
                1 if r.resource_type in preferred_types else 0,
                1 if r.difficulty == pref_diff else 0,
            ),
            reverse=True,
        )
        res_payload = [
            {
                "title": r.title,
                "resource_type": r.resource_type,
                "url": r.url,
                "difficulty": r.difficulty,
                "estimated_hours": r.estimated_hours,
                "provider": r.provider,
            }
            for r in sorted_resources
        ]

        core_text = "core requirement" if gap_item["is_core"] else "supporting skill"
        prereq_note = (
            f" Recommended after/alongside prerequisites: {', '.join(prereq_names)}."
            if prereq_names
            else " No unmet prerequisites—ready to start immediately."
        )
        reason = (
            f"Target {career_name} requires {gap_item['target_proficiency']:.0f}% in {skill.name} "
            f"({core_text}); your current proficiency is {gap_item['student_proficiency']:.0f}% "
            f"(gap: {gap_item['skill_gap']:.0f}%). Fits ~{est_hours}h (~{est_weeks} wk at {weekly_hours}h/wk).{prereq_note}"
        )

        rec = Recommendation(
            user_id=user_id,
            skill_id=skill.id,
            career_id=career_id,
            priority_rank=rank,
            priority_score=gap_item["priority_score"],
            skill_gap=gap_item["skill_gap"],
            estimated_hours=est_hours,
            reason=reason,
            prerequisites=prereq_names,
            resources=res_payload,
            status="active",
        )
        db.add(rec)
        created.append(rec)

    db.commit()
    for rec in created:
        db.refresh(rec)
    return created


def mark_recommendation_completed(db: Session, user_id: str, recommendation_id: str) -> Recommendation | None:
    from app.db.base import utc_now
    from app.models.roadmap import LearningRoadmap

    rec = (
        db.query(Recommendation)
        .filter(Recommendation.id == recommendation_id, Recommendation.user_id == user_id)
        .first()
    )
    if not rec:
        return None

    # Idempotent guard: avoid duplicate ProgressRecord entries on repeat requests
    if rec.status == "completed":
        return rec

    rec.status = "completed"
    db.add(
        ProgressRecord(
            user_id=user_id,
            activity_type="topic_completed",
            skill_id=rec.skill_id,
            reference_id=rec.id,
            hours_spent=rec.estimated_hours,
            score_delta=5.0,
            notes=f"Completed recommended topic ({rec.skill_id})",
        )
    )

    # Synchronize matching roadmap topics for the student's active roadmap
    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics))
        .filter(LearningRoadmap.user_id == user_id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    if roadmap:
        changed = False
        for topic in roadmap.topics:
            if topic.skill_id == rec.skill_id and topic.status != "completed":
                topic.status = "completed"
                topic.completed_at = utc_now()
                changed = True
        if changed:
            total = len(roadmap.topics)
            completed = sum(1 for t in roadmap.topics if t.status == "completed")
            roadmap.progress_percentage = round((completed / total) * 100.0, 2) if total else 0.0
            roadmap.updated_at = utc_now()

    db.commit()
    db.refresh(rec)
    return rec
