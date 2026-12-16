"""Gamification & Achievement System: real activity streaks and earned badges."""

from datetime import date, timedelta

from app.models.advanced import GitHubEvaluation, MockInterview, ResumeAnalysis, UserAchievement
from app.models.document import Document
from app.models.quiz import QuizAttempt
from app.models.roadmap import LearningRoadmap, ProgressRecord
from sqlalchemy.orm import Session, joinedload

BADGE_DEFINITIONS = [
    {
        "slug": "first-document",
        "title": "Knowledge Indexer",
        "description": "Uploaded and indexed your first academic PDF into ChromaDB.",
        "category": "Study",
    },
    {
        "slug": "first-quiz",
        "title": "Baseline Calibrator",
        "description": "Completed your first adaptive diagnostic quiz.",
        "category": "Assessment",
    },
    {
        "slug": "quiz-high-scorer",
        "title": "Precision Scholar",
        "description": "Achieved 80% or higher on a diagnostic quiz.",
        "category": "Assessment",
    },
    {
        "slug": "resume-audited",
        "title": "ATS Ready",
        "description": "Analyzed your PDF resume against role keywords.",
        "category": "Career",
    },
    {
        "slug": "interview-finisher",
        "title": "Interview Challenger",
        "description": "Completed a full AI Mock Interview session.",
        "category": "Interview",
    },
    {
        "slug": "github-evaluated",
        "title": "Open Portfolio Builder",
        "description": "Evaluated public GitHub repositories for engineering quality.",
        "category": "Portfolio",
    },
    {
        "slug": "roadmap-halfway",
        "title": "Milestone Momentum",
        "description": "Reached 50% completion on your personalized learning roadmap.",
        "category": "Roadmap",
    },
    {
        "slug": "streak-3-days",
        "title": "3-Day Focus Streak",
        "description": "Logged learning activities on 3 consecutive days.",
        "category": "Consistency",
    },
]


def _compute_streaks(activity_dates: set[date]) -> tuple[int, int]:
    if not activity_dates:
        return 0, 0
    sorted_days = sorted(activity_dates)

    # Longest streak
    longest = 1
    run = 1
    for i in range(1, len(sorted_days)):
        if sorted_days[i] == sorted_days[i - 1] + timedelta(days=1):
            run += 1
            longest = max(longest, run)
        else:
            run = 1

    # Current streak ending today or yesterday
    today = date.today()
    anchor = today if today in activity_dates else (today - timedelta(days=1) if (today - timedelta(days=1)) in activity_dates else None)
    current = 0
    if anchor:
        cursor = anchor
        while cursor in activity_dates:
            current += 1
            cursor -= timedelta(days=1)

    return current, longest


def sync_and_get_achievements(db: Session, user_id: str) -> dict:
    """Evaluate real user milestones, persist newly unlocked badges, and return gamification state."""
    docs_count = db.query(Document).filter(Document.user_id == user_id).count()
    attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == user_id).all()
    resumes_count = db.query(ResumeAnalysis).filter(ResumeAnalysis.user_id == user_id).count()
    completed_interviews = (
        db.query(MockInterview)
        .filter(MockInterview.user_id == user_id, MockInterview.status == "completed")
        .count()
    )
    gh_count = db.query(GitHubEvaluation).filter(GitHubEvaluation.user_id == user_id).count()
    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics))
        .filter(LearningRoadmap.user_id == user_id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    records = db.query(ProgressRecord).filter(ProgressRecord.user_id == user_id).all()

    activity_dates: set[date] = set()
    for r in records:
        if r.recorded_at:
            activity_dates.add(r.recorded_at.date())
    for a in attempts:
        if a.submitted_at:
            activity_dates.add(a.submitted_at.date())

    current_streak, longest_streak = _compute_streaks(activity_dates)

    unlocked_checks = {
        "first-document": docs_count >= 1,
        "first-quiz": len(attempts) >= 1,
        "quiz-high-scorer": any(a.score_percentage >= 80.0 for a in attempts),
        "resume-audited": resumes_count >= 1,
        "interview-finisher": completed_interviews >= 1,
        "github-evaluated": gh_count >= 1,
        "roadmap-halfway": bool(roadmap and roadmap.progress_percentage >= 50.0),
        "streak-3-days": longest_streak >= 3,
    }

    existing = {
        b.badge_slug: b
        for b in db.query(UserAchievement).filter(UserAchievement.user_id == user_id).all()
    }

    newly_unlocked = False
    for bdef in BADGE_DEFINITIONS:
        if unlocked_checks.get(bdef["slug"]) and bdef["slug"] not in existing:
            badge = UserAchievement(
                user_id=user_id,
                badge_slug=bdef["slug"],
                title=bdef["title"],
                description=bdef["description"],
                category=bdef["category"],
                metadata_json={"source": "deterministic_milestone"},
            )
            db.add(badge)
            existing[bdef["slug"]] = badge
            newly_unlocked = True

    if newly_unlocked:
        db.commit()

    badges_out = []
    for bdef in BADGE_DEFINITIONS:
        earned = existing.get(bdef["slug"])
        badges_out.append(
            {
                "slug": bdef["slug"],
                "title": bdef["title"],
                "description": bdef["description"],
                "category": bdef["category"],
                "earned": earned is not None,
                "earned_at": earned.earned_at if earned else None,
            }
        )

    earned_count = sum(1 for b in badges_out if b["earned"])
    xp_points = (
        docs_count * 25
        + len(attempts) * 40
        + completed_interviews * 60
        + resumes_count * 35
        + gh_count * 35
        + earned_count * 50
    )

    return {
        "current_streak_days": current_streak,
        "longest_streak_days": longest_streak,
        "active_days_count": len(activity_dates),
        "xp_points": xp_points,
        "earned_count": earned_count,
        "total_badges": len(BADGE_DEFINITIONS),
        "badges": badges_out,
    }
