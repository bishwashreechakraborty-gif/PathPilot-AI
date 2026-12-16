"""AI Resume Analyzer REST endpoints."""

from datetime import datetime

from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.advanced import ResumeAnalysis
from app.models.user import User
from app.services.resume_service import analyze_resume_upload
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

router = APIRouter(prefix="/resumes", tags=["AI Resume Analyzer"])


class ResumeAnalysisOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    file_size_bytes: int
    parsed_sections: dict
    job_description: str | None = None
    ats_score: float
    matched_keywords: list[str]
    missing_keywords: list[str]
    recommendations: list[str]
    created_at: datetime


@router.post("/analyze", response_model=ResumeAnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("15/minute")
async def analyze_resume(
    request: Request,
    file: UploadFile = File(...),
    job_description: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeAnalysisOut:
    file_bytes = await file.read()
    record = analyze_resume_upload(
        db=db,
        user_id=current_user.id,
        file_bytes=file_bytes,
        filename=file.filename or "resume.pdf",
        job_description=job_description,
    )
    return ResumeAnalysisOut.model_validate(record)


@router.get("", response_model=list[ResumeAnalysisOut])
def list_resume_analyses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResumeAnalysisOut]:
    rows = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .all()
    )
    return [ResumeAnalysisOut.model_validate(r) for r in rows]


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume_analysis(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    row = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.id == resume_id, ResumeAnalysis.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume analysis not found")
    db.delete(row)
    db.commit()
