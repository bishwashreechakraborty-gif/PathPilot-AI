"""Career Readiness Intelligence Engine: explainable multi-dimensional readiness scoring."""

from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.advanced import GitHubEvaluation, MockInterview, ResumeAnalysis
from app.models.quiz import QuizAttempt
from app.models.roadmap import LearningRoadmap
from sqlalchemy.orm import Session, joinedload


def compute_career_readiness_intelligence(db: Session, user_id: str) -> dict:
    """Calculate explainable career readiness across skills, projects/resume, aptitude, and interviews."""
    gap_analysis = compute_skill_gap_analysis(db, user_id)
    skill_score = float(gap_analysis["readiness_percentage"])

    attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == user_id).all()
    aptitude_evaluated = len(attempts) > 0
    aptitude_score = (
        round(sum(a.score_percentage for a in attempts) / len(attempts), 2)
        if attempts
        else 0.0
    )

    latest_gh = (
        db.query(GitHubEvaluation)
        .filter(GitHubEvaluation.user_id == user_id)
        .order_by(GitHubEvaluation.created_at.desc())
        .first()
    )
    latest_resume = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == user_id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    project_signals: list[float] = []
    if latest_gh is not None:
        project_signals.append(float(latest_gh.portfolio_score))
    if latest_resume is not None and latest_resume.ats_score > 0:
        project_signals.append(float(latest_resume.ats_score))
    projects_evaluated = len(project_signals) > 0
    projects_score = (
        round(sum(project_signals) / len(project_signals), 2)
        if project_signals
        else 0.0
    )

    completed_interviews = (
        db.query(MockInterview)
        .filter(
            MockInterview.user_id == user_id,
            MockInterview.status == "completed",
            MockInterview.overall_score.isnot(None),
        )
        .all()
    )
    interview_evaluated = len(completed_interviews) > 0
    interview_score = (
        round(sum(float(i.overall_score or 0.0) for i in completed_interviews) / len(completed_interviews), 2)
        if completed_interviews
        else 0.0
    )

    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics))
        .filter(LearningRoadmap.user_id == user_id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    roadmap_progress = float(roadmap.progress_percentage) if roadmap else 0.0

    # Transparent weighted formula (always grounded in real stored records)
    weights = {
        "skills": 0.40,
        "aptitude": 0.25,
        "projects": 0.20,
        "interviews": 0.15,
    }
    overall_score = round(
        skill_score * weights["skills"]
        + aptitude_score * weights["aptitude"]
        + projects_score * weights["projects"]
        + interview_score * weights["interviews"],
        2,
    )

    if overall_score >= 80:
        band = "Internship & Placement Ready"
    elif overall_score >= 60:
        band = "Competitive Developing"
    elif overall_score >= 35:
        band = "Building Foundations"
    else:
        band = "Early Assessment Stage"

    dimensions = [
        {
            "key": "skills",
            "label": "Technical Skill Mastery",
            "score": skill_score,
            "weight": weights["skills"],
            "weighted_contribution": round(skill_score * weights["skills"], 2),
            "evaluated": any(g["student_proficiency"] > 0 for g in gap_analysis["gaps"]),
            "evidence": f"{sum(1 for g in gap_analysis['gaps'] if g['status'] == 'mastered')}/{len(gap_analysis['gaps'])} target skills mastered for {gap_analysis['career_name']}.",
        },
        {
            "key": "aptitude",
            "label": "Quiz & Aptitude Performance",
            "score": aptitude_score,
            "weight": weights["aptitude"],
            "weighted_contribution": round(aptitude_score * weights["aptitude"], 2),
            "evaluated": aptitude_evaluated,
            "evidence": (
                f"Average {aptitude_score}% across {len(attempts)} completed diagnostic quiz(zes)."
                if aptitude_evaluated
                else "No diagnostic quizzes completed yet."
            ),
        },
        {
            "key": "projects",
            "label": "Projects, GitHub & Resume",
            "score": projects_score,
            "weight": weights["projects"],
            "weighted_contribution": round(projects_score * weights["projects"], 2),
            "evaluated": projects_evaluated,
            "evidence": (
                f"GitHub: {latest_gh.portfolio_score if latest_gh else 'N/A'}% | Resume ATS: {latest_resume.ats_score if latest_resume else 'N/A'}%."
                if projects_evaluated
                else "Run GitHub Portfolio Evaluator or AI Resume Analyzer to score this dimension."
            ),
        },
        {
            "key": "interviews",
            "label": "Mock Interview Performance",
            "score": interview_score,
            "weight": weights["interviews"],
            "weighted_contribution": round(interview_score * weights["interviews"], 2),
            "evaluated": interview_evaluated,
            "evidence": (
                f"Average {interview_score}% across {len(completed_interviews)} completed mock interview(s)."
                if interview_evaluated
                else "Complete a Mock Interview session to measure communication & technical depth."
            ),
        },
    ]

    weaknesses: list[str] = []
    for g in gap_analysis["weak_topics"][:3]:
        weaknesses.append(
            f"Skill gap in {g['skill_name']}: {g['student_proficiency']:.0f}% vs {g['target_proficiency']:.0f}% target."
        )
    if not aptitude_evaluated:
        weaknesses.append("Aptitude not yet measured—complete a diagnostic quiz to calibrate proficiency.")
    elif aptitude_score < 65:
        weaknesses.append(f"Average quiz score ({aptitude_score}%) is below the 65% placement benchmark.")
    if not projects_evaluated:
        weaknesses.append("Portfolio & Resume not yet audited—analyze your PDF resume and GitHub repositories.")
    if not interview_evaluated:
        weaknesses.append("No mock interviews completed yet—practice role-specific technical and HR responses.")
    elif interview_score < 65:
        weaknesses.append(f"Mock interview average ({interview_score}%) indicates room to sharpen structured answers.")

    return {
        "career_id": gap_analysis["career_id"],
        "career_name": gap_analysis["career_name"],
        "overall_readiness_score": overall_score,
        "readiness_band": band,
        "roadmap_progress": roadmap_progress,
        "dimensions": dimensions,
        "weaknesses": weaknesses,
        "top_skill_gaps": gap_analysis["gaps"][:5],
        "formula_explanation": (
            "Weighted composite: 40% Skill Mastery + 25% Quiz Aptitude + "
            "20% GitHub/Resume Portfolio + 15% Mock Interview Performance."
        ),
    }
