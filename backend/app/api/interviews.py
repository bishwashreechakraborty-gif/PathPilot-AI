"""AI Mock Interview Studio REST endpoints."""

from datetime import datetime

from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.advanced import MockInterview
from app.models.user import User
from app.services.interview_service import evaluate_interview_turn, start_mock_interview
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/interviews", tags=["AI Mock Interview Studio"])


class StartInterviewRequest(BaseModel):
    role_title: str = Field(default="Software Engineer", min_length=2, max_length=160)
    interview_type: str = Field(default="mixed", pattern="^(technical|hr|mixed)$")
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    num_questions: int = Field(default=4, ge=2, le=8)
    career_id: str | None = None


class AnswerTurnRequest(BaseModel):
    answer: str = Field(..., min_length=5, max_length=5000)


class InterviewTurnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    order_index: int
    category: str
    question: str
    evaluation_rubric: list[str]
    student_answer: str | None = None
    score: float | None = None
    criteria_scores: dict | None = None
    feedback: str | None = None
    improvement_suggestions: list[str] = []
    answered_at: datetime | None = None


class MockInterviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    role_title: str
    interview_type: str
    difficulty: str
    status: str
    overall_score: float | None = None
    created_at: datetime
    completed_at: datetime | None = None
    turns: list[InterviewTurnOut] = []


@router.post("/start", response_model=MockInterviewOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
def create_interview(
    request: Request,
    payload: StartInterviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MockInterviewOut:
    interview = start_mock_interview(
        db=db,
        user_id=current_user.id,
        role_title=payload.role_title,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        num_questions=payload.num_questions,
        career_id=payload.career_id,
    )
    return MockInterviewOut.model_validate(interview)


@router.get("", response_model=list[MockInterviewOut])
def list_interviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MockInterviewOut]:
    rows = (
        db.query(MockInterview)
        .options(joinedload(MockInterview.turns))
        .filter(MockInterview.user_id == current_user.id)
        .order_by(MockInterview.created_at.desc())
        .all()
    )
    return [MockInterviewOut.model_validate(r) for r in rows]


@router.get("/{interview_id}", response_model=MockInterviewOut)
def get_interview(
    interview_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MockInterviewOut:
    row = (
        db.query(MockInterview)
        .options(joinedload(MockInterview.turns))
        .filter(MockInterview.id == interview_id, MockInterview.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mock interview not found")
    return MockInterviewOut.model_validate(row)


@router.post("/{interview_id}/turns/{turn_id}/answer", response_model=MockInterviewOut)
@limiter.limit("30/minute")
def submit_interview_answer(
    request: Request,
    interview_id: str,
    turn_id: str,
    payload: AnswerTurnRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MockInterviewOut:
    try:
        updated = evaluate_interview_turn(
            db=db,
            user_id=current_user.id,
            interview_id=interview_id,
            turn_id=turn_id,
            answer=payload.answer,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return MockInterviewOut.model_validate(updated)
