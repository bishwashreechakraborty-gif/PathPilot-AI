"""GitHub Portfolio Evaluator REST endpoints."""

from datetime import datetime

from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.advanced import GitHubEvaluation
from app.models.user import User
from app.services.github_service import evaluate_github_portfolio
from fastapi import APIRouter, Depends, Header, Request, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

router = APIRouter(prefix="/github", tags=["GitHub Portfolio Evaluator"])


class GitHubEvaluateRequest(BaseModel):
    github_username: str = Field(..., min_length=1, max_length=60)


class GitHubEvaluationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    github_username: str
    repos_analyzed: int
    portfolio_score: float
    languages_summary: dict
    repo_details: list[dict]
    strengths: list[str]
    improvements: list[str]
    created_at: datetime


@router.post("/evaluate", response_model=GitHubEvaluationOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def run_github_evaluation(
    request: Request,
    payload: GitHubEvaluateRequest,
    x_github_token: str | None = Header(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GitHubEvaluationOut:
    record = evaluate_github_portfolio(
        db=db,
        user_id=current_user.id,
        github_username=payload.github_username,
        github_token=x_github_token,
    )
    return GitHubEvaluationOut.model_validate(record)


@router.get("/history", response_model=list[GitHubEvaluationOut])
def list_github_evaluations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[GitHubEvaluationOut]:
    rows = (
        db.query(GitHubEvaluation)
        .filter(GitHubEvaluation.user_id == current_user.id)
        .order_by(GitHubEvaluation.created_at.desc())
        .all()
    )
    return [GitHubEvaluationOut.model_validate(r) for r in rows]
