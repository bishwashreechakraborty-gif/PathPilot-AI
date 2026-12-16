"""Adaptive Learning Planner: weekly schedule generation from skill gaps, quiz history, and study hours."""

from datetime import date, timedelta

from app.db.base import utc_now
from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.advanced import StudyPlanItem
from app.models.career import Skill
from app.models.quiz import QuizAttempt
from app.models.roadmap import ProgressRecord
from app.models.user import StudentProfile
from sqlalchemy.orm import Session, joinedload


def _current_week_monday() -> str:
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    return monday.isoformat()


def generate_weekly_study_plan(db: Session, user_id: str) -> list[StudyPlanItem]:
    """Generate a personalized 7-day learning plan adapted to quiz weaknesses and weekly hours."""
    week_start = _current_week_monday()
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    weekly_hours = profile.weekly_study_hours if profile else 10
    total_minutes_budget = max(180, weekly_hours * 60)

    analysis = compute_skill_gap_analysis(db, user_id)
    skills_by_id = {
        s.id: s for s in db.query(Skill).options(joinedload(Skill.resources)).all()
    }

    # Inspect recent quiz attempts to schedule targeted revision sessions
    recent_attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == user_id)
        .order_by(QuizAttempt.submitted_at.desc())
        .limit(5)
        .all()
    )
    weak_quiz_topics: list[tuple[str, float]] = []
    for att in recent_attempts:
        for tag, stats in (att.topic_breakdown or {}).items():
            acc = float(stats.get("accuracy", 100.0))
            if acc < 75.0:
                weak_quiz_topics.append((tag, acc))
    weak_quiz_topics.sort(key=lambda x: x[1])

    # Clear pending tasks for this week while keeping already completed tasks
    db.query(StudyPlanItem).filter(
        StudyPlanItem.user_id == user_id,
        StudyPlanItem.week_start_date == week_start,
        StudyPlanItem.status != "completed",
    ).delete()

    existing_completed = (
        db.query(StudyPlanItem)
        .filter(
            StudyPlanItem.user_id == user_id,
            StudyPlanItem.week_start_date == week_start,
            StudyPlanItem.status == "completed",
        )
        .all()
    )
    used_minutes = sum(item.estimated_minutes for item in existing_completed)
    remaining_budget = max(120, total_minutes_budget - used_minutes)

    plan_tasks: list[dict] = []

    # 1. Schedule revision sessions for weak quiz topics first
    for tag, acc in weak_quiz_topics[:2]:
        plan_tasks.append(
            {
                "title": f"Revision: {tag}",
                "task_type": "revision",
                "skill_id": None,
                "estimated_minutes": 45,
                "reason": f"Recent quiz accuracy in '{tag}' was {acc:.0f}% (< 75% mastery threshold).",
                "resource_title": None,
                "resource_url": None,
            }
        )

    # 2. Schedule core study + practice tasks for top skill gaps
    for gap_item in analysis["gaps"][:5]:
        if gap_item["skill_gap"] <= 3.0:
            continue
        sk = skills_by_id.get(gap_item["skill_id"])
        res = sk.resources[0] if sk and sk.resources else None
        plan_tasks.append(
            {
                "title": f"Study: {gap_item['skill_name']}",
                "task_type": "study",
                "skill_id": gap_item["skill_id"],
                "estimated_minutes": 60,
                "reason": (
                    f"Closes {gap_item['skill_gap']:.0f}% gap toward {analysis['career_name']} "
                    f"({gap_item['student_proficiency']:.0f}% / {gap_item['target_proficiency']:.0f}%)."
                ),
                "resource_title": res.title if res else None,
                "resource_url": res.url if res else None,
            }
        )
        plan_tasks.append(
            {
                "title": f"Hands-on Practice & Quiz: {gap_item['skill_name']}",
                "task_type": "practice",
                "skill_id": gap_item["skill_id"],
                "estimated_minutes": 45,
                "reason": "Reinforce active recall and calibrate proficiency via practice/quiz.",
                "resource_title": res.title if res else None,
                "resource_url": res.url if res else None,
            }
        )

    # 3. Always include a weekly diagnostic check
    plan_tasks.append(
        {
            "title": f"Weekly Diagnostic Quiz ({analysis['career_name']})",
            "task_type": "quiz",
            "skill_id": None,
            "estimated_minutes": 30,
            "reason": "Re-measure skill readiness and adapt next week's study allocation.",
            "resource_title": None,
            "resource_url": None,
        }
    )

    created: list[StudyPlanItem] = []
    allocated = 0
    for idx, task in enumerate(plan_tasks):
        if allocated + task["estimated_minutes"] > remaining_budget and len(created) >= 3:
            break
        allocated += task["estimated_minutes"]
        item = StudyPlanItem(
            user_id=user_id,
            week_start_date=week_start,
            day_of_week=idx % 7,
            title=task["title"],
            task_type=task["task_type"],
            skill_id=task["skill_id"],
            estimated_minutes=task["estimated_minutes"],
            reason=task["reason"],
            resource_title=task["resource_title"],
            resource_url=task["resource_url"],
            status="pending",
        )
        db.add(item)
        created.append(item)

    db.commit()
    return (
        db.query(StudyPlanItem)
        .filter(StudyPlanItem.user_id == user_id, StudyPlanItem.week_start_date == week_start)
        .order_by(StudyPlanItem.day_of_week, StudyPlanItem.id)
        .all()
    )


def get_weekly_study_plan(db: Session, user_id: str) -> list[StudyPlanItem]:
    week_start = _current_week_monday()
    items = (
        db.query(StudyPlanItem)
        .filter(StudyPlanItem.user_id == user_id, StudyPlanItem.week_start_date == week_start)
        .order_by(StudyPlanItem.day_of_week, StudyPlanItem.id)
        .all()
    )
    if not items:
        return generate_weekly_study_plan(db, user_id)
    return items


def toggle_study_plan_item(db: Session, user_id: str, item_id: str, status: str) -> StudyPlanItem | None:
    item = (
        db.query(StudyPlanItem)
        .filter(StudyPlanItem.id == item_id, StudyPlanItem.user_id == user_id)
        .first()
    )
    if not item:
        return None
    old_status = item.status
    item.status = status
    item.completed_at = utc_now() if status == "completed" else None

    if old_status != "completed" and status == "completed":
        db.add(
            ProgressRecord(
                user_id=user_id,
                activity_type="study_session",
                skill_id=item.skill_id,
                reference_id=item.id,
                hours_spent=round(item.estimated_minutes / 60.0, 2),
                notes=f"Completed planner task '{item.title}'",
            )
        )
    db.commit()
    db.refresh(item)
    return item
