"""Quiz generation, submission, and attempt history REST endpoints."""

from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.session import get_db
from app.ml.recommender import generate_personalized_recommendations
from app.models.quiz import Quiz, QuizAttempt
from app.models.user import User
from app.schemas.quizzes import (
    QuestionReviewOut,
    QuizGenerateRequest,
    QuizHistoryItemOut,
    QuizOut,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from app.services.quiz_service import evaluate_quiz_attempt, generate_quiz_for_student
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/quizzes", tags=["Quizzes & Assessments"])


@router.post("/generate", response_model=QuizOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
def generate_quiz(
    request: Request,
    payload: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizOut:
    try:
        quiz = generate_quiz_for_student(
            db=db,
            user_id=current_user.id,
            topic=payload.topic.strip(),
            difficulty=payload.difficulty,
            num_questions=payload.num_questions,
            document_id=payload.document_id,
            skill_id=payload.skill_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    quiz_loaded = (
        db.query(Quiz)
        .options(joinedload(Quiz.questions))
        .filter(Quiz.id == quiz.id)
        .first()
    )
    out = QuizOut.model_validate(quiz_loaded)
    out.generation_mode = getattr(quiz, "generation_mode", "local_fallback")
    return out


@router.get("/history", response_model=list[QuizHistoryItemOut])
def get_quiz_history(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[QuizHistoryItemOut]:
    attempts = (
        db.query(QuizAttempt)
        .options(joinedload(QuizAttempt.quiz))
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.submitted_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [
        QuizHistoryItemOut(
            attempt_id=a.id,
            quiz_id=a.quiz_id,
            quiz_title=a.quiz.title if a.quiz else "Assessment",
            topic=a.quiz.topic if a.quiz else "General",
            difficulty=a.quiz.difficulty if a.quiz else "intermediate",
            score_percentage=a.score_percentage,
            correct_count=a.correct_count,
            total_questions=a.total_questions,
            topic_breakdown=a.topic_breakdown,
            submitted_at=a.submitted_at,
        )
        for a in attempts
    ]


@router.get("/{quiz_id}", response_model=QuizOut)
def get_quiz(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizOut:
    quiz = (
        db.query(Quiz)
        .options(joinedload(Quiz.questions))
        .filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id)
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    existing_attempt = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.quiz_id == quiz.id, QuizAttempt.user_id == current_user.id)
        .first()
    )
    out = QuizOut.model_validate(quiz)
    out.submitted_attempt_id = existing_attempt.id if existing_attempt else None
    return out


@router.post("/{quiz_id}/submit", response_model=QuizSubmitResponse)
def submit_quiz(
    quiz_id: str,
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizSubmitResponse:
    quiz = (
        db.query(Quiz)
        .options(joinedload(Quiz.questions))
        .filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id)
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    existing_attempt = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.quiz_id == quiz.id, QuizAttempt.user_id == current_user.id)
        .first()
    )
    if existing_attempt:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This quiz has already been submitted. Generate a new quiz to reassess your proficiency.",
        )

    attempt, review = evaluate_quiz_attempt(
        db=db,
        quiz=quiz,
        user_id=current_user.id,
        answers=payload.answers,
        time_taken_seconds=payload.time_taken_seconds,
    )
    # Dynamically update recommendations whenever assessment performance changes
    generate_personalized_recommendations(db, current_user.id, refresh_existing=True)

    sorted_topics = sorted(
        attempt.topic_breakdown.items(),
        key=lambda kv: kv[1].get("accuracy", 0.0),
    )
    if sorted_topics:
        weakest_tag, weakest_stats = sorted_topics[0]
        strongest_tag, strongest_stats = sorted_topics[-1]
        feedback = (
            f"Strongest topic: {strongest_tag} ({strongest_stats.get('accuracy', 0)}% accuracy). "
            f"Focus next on: {weakest_tag} ({weakest_stats.get('accuracy', 0)}% accuracy)."
        )
    else:
        feedback = "Assessment evaluated."

    return QuizSubmitResponse(
        attempt_id=attempt.id,
        quiz_id=quiz.id,
        score_percentage=attempt.score_percentage,
        correct_count=attempt.correct_count,
        total_questions=attempt.total_questions,
        topic_breakdown=attempt.topic_breakdown,
        topic_feedback=feedback,
        review=[QuestionReviewOut(**r) for r in review],
        submitted_at=attempt.submitted_at,
    )
