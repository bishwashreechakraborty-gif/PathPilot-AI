"""Deterministic Learning Roadmap builder and dynamic progress tracker."""


from app.db.base import utc_now
from app.ml.recommender import _topological_prerequisite_sort
from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.career import CareerProfile, Skill
from app.models.roadmap import LearningRoadmap, ProgressRecord, Recommendation, RoadmapTopic
from app.models.user import StudentProfile
from sqlalchemy.orm import Session, joinedload


def build_or_update_roadmap(
    db: Session,
    user_id: str,
    target_career_id: str | None = None,
    weekly_hours: int | None = None,
) -> LearningRoadmap:
    """Create a prerequisite-ordered weekly learning roadmap for the student."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    if profile and target_career_id:
        career = db.query(CareerProfile).filter(CareerProfile.id == target_career_id).first()
        if not career:
            raise ValueError("Target career profile not found")
        profile.target_career_id = career.id
    if profile and weekly_hours:
        profile.weekly_study_hours = weekly_hours

    effective_hours = weekly_hours or (profile.weekly_study_hours if profile else 10)
    analysis = compute_skill_gap_analysis(db, user_id, career_id=target_career_id)
    career_id = analysis["career_id"]
    career_name = analysis["career_name"]

    skills_by_id = {
        s.id: s for s in db.query(Skill).options(joinedload(Skill.resources)).all()
    }

    # Preserve completed status of any matching skills from prior roadmap
    prior = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics))
        .filter(LearningRoadmap.user_id == user_id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    prior_status_by_skill: dict[str, tuple[str, object]] = {}
    if prior:
        for t in prior.topics:
            prior_status_by_skill[t.skill_id] = (t.status, t.completed_at)
        db.delete(prior)
        db.flush()

    ordered = _topological_prerequisite_sort(analysis["gaps"], skills_by_id)

    # Bin topics into weekly targets using effective weekly_hours
    current_week = 1
    week_hours_acc = 0.0
    topic_rows: list[RoadmapTopic] = []
    completed_count = 0

    for idx, gap_item in enumerate(ordered):
        skill = skills_by_id.get(gap_item["skill_id"])
        if not skill:
            continue

        gap_ratio = max(0.25, min(1.0, gap_item["skill_gap"] / max(gap_item["target_proficiency"], 1.0)))
        est_hours = round(max(2.0, skill.default_study_hours * gap_ratio), 1)

        if week_hours_acc > 0 and week_hours_acc + est_hours > effective_hours:
            current_week += 1
            week_hours_acc = 0.0
        week_hours_acc += est_hours

        prev_status, prev_completed = prior_status_by_skill.get(skill.id, ("pending", None))
        if gap_item["skill_gap"] <= 5.0 and prev_status == "pending":
            prev_status = "completed"
            prev_completed = utc_now()
        if prev_status == "completed":
            completed_count += 1

        prereq_names = [
            skills_by_id[pid].name for pid in skill.prerequisite_skill_ids if pid in skills_by_id
        ]
        res_list = [
            {
                "title": r.title,
                "resource_type": r.resource_type,
                "url": r.url,
                "provider": r.provider,
            }
            for r in skill.resources
        ]

        topic_rows.append(
            RoadmapTopic(
                skill_id=skill.id,
                title=f"Master {skill.name}",
                description=(
                    f"Close {gap_item['skill_gap']:.0f}% gap toward {career_name} target "
                    f"({gap_item['target_proficiency']:.0f}%). {skill.description}"
                ),
                week_number=current_week,
                order_index=idx,
                estimated_hours=est_hours,
                priority_score=gap_item["priority_score"],
                status=prev_status,
                prerequisites=prereq_names,
                resources=res_list,
                completed_at=prev_completed,
            )
        )

    total_topics = len(topic_rows)
    progress_pct = round((completed_count / total_topics) * 100.0, 2) if total_topics else 0.0

    roadmap = LearningRoadmap(
        user_id=user_id,
        career_id=career_id,
        title=f"{career_name} Personalized Roadmap",
        weekly_hours=effective_hours,
        target_weeks=max(1, current_week),
        progress_percentage=progress_pct,
        topics=topic_rows,
    )
    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)
    return roadmap


def update_roadmap_topic_status(
    db: Session,
    user_id: str,
    topic_id: str,
    new_status: str,
) -> LearningRoadmap | None:
    topic = (
        db.query(RoadmapTopic)
        .join(LearningRoadmap)
        .filter(RoadmapTopic.id == topic_id, LearningRoadmap.user_id == user_id)
        .first()
    )
    if not topic:
        return None

    old_status = topic.status
    topic.status = new_status
    topic.completed_at = utc_now() if new_status == "completed" else None

    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics), joinedload(LearningRoadmap.career))
        .filter(LearningRoadmap.id == topic.roadmap_id)
        .first()
    )
    if roadmap:
        total = len(roadmap.topics)
        completed = sum(1 for t in roadmap.topics if t.status == "completed")
        roadmap.progress_percentage = round((completed / total) * 100.0, 2) if total else 0.0
        roadmap.updated_at = utc_now()

    if old_status != "completed" and new_status == "completed":
        db.add(
            ProgressRecord(
                user_id=user_id,
                activity_type="topic_completed",
                skill_id=topic.skill_id,
                reference_id=topic.id,
                hours_spent=topic.estimated_hours,
                score_delta=5.0,
                notes=f"Completed roadmap topic '{topic.title}'",
            )
        )
        # Synchronize matching recommendations
        matching_recs = (
            db.query(Recommendation)
            .filter(
                Recommendation.user_id == user_id,
                Recommendation.skill_id == topic.skill_id,
                Recommendation.status == "active",
            )
            .all()
        )
        for rec in matching_recs:
            rec.status = "completed"
    elif old_status == "completed" and new_status != "completed":
        matching_recs = (
            db.query(Recommendation)
            .filter(
                Recommendation.user_id == user_id,
                Recommendation.skill_id == topic.skill_id,
                Recommendation.status == "completed",
            )
            .all()
        )
        for rec in matching_recs:
            rec.status = "active"

    db.commit()
    db.refresh(roadmap)
    return roadmap
