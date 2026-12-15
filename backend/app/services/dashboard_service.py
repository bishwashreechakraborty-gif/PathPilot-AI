"""Real-data student dashboard summary and analytics aggregations."""

from collections import defaultdict

from app.core.config import get_settings
from app.ml.recommender import generate_personalized_recommendations
from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.document import Document
from app.models.quiz import QuizAttempt
from app.models.roadmap import LearningRoadmap, ProgressRecord, Recommendation
from app.models.user import StudentProfile
from app.services.roadmap_service import build_or_update_roadmap
from sqlalchemy.orm import Session, joinedload


def get_dashboard_summary(db: Session, user_id: str) -> dict:
    settings = get_settings()
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    docs_count = db.query(Document).filter(Document.user_id == user_id).count()

    attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == user_id).all()
    quizzes_completed = len(attempts)
    avg_quiz = round(sum(a.score_percentage for a in attempts) / quizzes_completed, 2) if attempts else 0.0

    records = db.query(ProgressRecord).filter(ProgressRecord.user_id == user_id).all()
    logged_hours = round(sum(r.hours_spent for r in records), 2)

    analysis = compute_skill_gap_analysis(db, user_id)

    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics))
        .filter(LearningRoadmap.user_id == user_id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    if not roadmap:
        roadmap = build_or_update_roadmap(db, user_id)
        roadmap = (
            db.query(LearningRoadmap)
            .options(joinedload(LearningRoadmap.topics))
            .filter(LearningRoadmap.id == roadmap.id)
            .first()
        )

    topics_sorted = sorted(roadmap.topics, key=lambda t: t.order_index)
    completed_topics = sum(1 for t in topics_sorted if t.status == "completed")
    upcoming = [t for t in topics_sorted if t.status != "completed"][:4]

    recs = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.skill))
        .filter(Recommendation.user_id == user_id, Recommendation.status == "active")
        .order_by(Recommendation.priority_rank)
        .limit(4)
        .all()
    )
    if not recs:
        recs = generate_personalized_recommendations(db, user_id, refresh_existing=True)[:4]

    overall_progress = round(
        0.5 * roadmap.progress_percentage + 0.5 * analysis["readiness_percentage"], 2
    )

    return {
        "career_readiness": analysis["readiness_percentage"],
        "target_career_name": analysis["career_name"],
        "overall_progress": overall_progress,
        "documents_count": docs_count,
        "quizzes_completed": quizzes_completed,
        "average_quiz_score": avg_quiz,
        "completed_topics": completed_topics,
        "total_topics": len(topics_sorted),
        "weekly_study_hours_target": profile.weekly_study_hours if profile else 10,
        "logged_study_hours": logged_hours,
        "top_gaps": analysis["gaps"][:5],
        "upcoming_targets": [
            {
                "id": t.id,
                "skill_id": t.skill_id,
                "title": t.title,
                "description": t.description,
                "week_number": t.week_number,
                "order_index": t.order_index,
                "estimated_hours": t.estimated_hours,
                "priority_score": t.priority_score,
                "status": t.status,
                "prerequisites": t.prerequisites,
                "resources": t.resources,
                "completed_at": t.completed_at,
            }
            for t in upcoming
        ],
        "top_recommendations": [
            {
                "id": r.id,
                "skill_id": r.skill_id,
                "skill_name": r.skill.name if r.skill else "Technical Skill",
                "category": r.skill.category if r.skill else "General",
                "priority_rank": r.priority_rank,
                "priority_score": r.priority_score,
                "skill_gap": r.skill_gap,
                "estimated_hours": r.estimated_hours,
                "reason": r.reason,
                "prerequisites": r.prerequisites,
                "resources": r.resources,
                "status": r.status,
            }
            for r in recs
        ],
        "llm_mode": "gemini_live" if settings.has_gemini_key else "local_fallback",
    }


def get_dashboard_analytics(db: Session, user_id: str) -> dict:
    attempts = (
        db.query(QuizAttempt)
        .options(joinedload(QuizAttempt.quiz))
        .filter(QuizAttempt.user_id == user_id)
        .order_by(QuizAttempt.submitted_at.asc())
        .all()
    )
    quiz_trend = [
        {
            "date": a.submitted_at.strftime("%Y-%m-%d"),
            "title": a.quiz.title if a.quiz else "Quiz",
            "score": a.score_percentage,
            "topic": a.quiz.topic if a.quiz else "General",
        }
        for a in attempts
    ]

    analysis = compute_skill_gap_analysis(db, user_id)
    skill_breakdown = [
        {
            "skill": g["skill_name"],
            "category": g["category"],
            "proficiency": g["student_proficiency"],
            "target": g["target_proficiency"],
            "gap": g["skill_gap"],
        }
        for g in analysis["gaps"]
    ]

    records = (
        db.query(ProgressRecord)
        .filter(ProgressRecord.user_id == user_id)
        .order_by(ProgressRecord.recorded_at.asc())
        .all()
    )
    weekly_buckets: dict[str, dict] = defaultdict(lambda: {"hours": 0.0, "activities": 0})
    for rec in records:
        iso_year, iso_week, _ = rec.recorded_at.isocalendar()
        key = f"{iso_year}-W{iso_week:02d}"
        weekly_buckets[key]["hours"] = round(weekly_buckets[key]["hours"] + rec.hours_spent, 2)
        weekly_buckets[key]["activities"] += 1

    weekly_activity = [
        {"week": wk, "hours": vals["hours"], "activities": vals["activities"]}
        for wk, vals in sorted(weekly_buckets.items())
    ]

    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics))
        .filter(LearningRoadmap.user_id == user_id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    status_counts = {"completed": 0, "in_progress": 0, "pending": 0}
    if roadmap:
        for t in roadmap.topics:
            if t.status in status_counts:
                status_counts[t.status] += 1

    return {
        "quiz_score_trend": quiz_trend,
        "skill_proficiency_breakdown": skill_breakdown,
        "weekly_activity": weekly_activity,
        "topic_status_counts": status_counts,
    }
