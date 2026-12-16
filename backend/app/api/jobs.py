"""Smart Job & Internship Matcher REST endpoints."""


from app.core.security import get_current_user
from app.db.session import get_db
from app.models.advanced import JobOpportunity
from app.models.user import User
from app.services.job_matcher_service import (
    create_user_job_posting,
    list_matched_jobs,
    upsert_job_application,
)
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

router = APIRouter(prefix="/jobs", tags=["Smart Job & Internship Matcher"])


class CreateJobRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    company: str = Field(..., min_length=2, max_length=150)
    location: str = Field(default="Remote / Hybrid", max_length=120)
    job_type: str = Field(default="internship", pattern="^(internship|full_time|part_time)$")
    apply_url: str | None = Field(default=None, max_length=500)
    description: str = Field(..., min_length=15, max_length=6000)
    required_skill_slugs: list[str] | None = None


class JobApplicationRequest(BaseModel):
    status: str = Field(..., pattern="^(saved|applied|interviewing|offer|rejected)$")
    notes: str | None = Field(default=None, max_length=2000)


@router.get("")
def get_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    return list_matched_jobs(db, current_user.id)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_job_posting(
    payload: CreateJobRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    job = create_user_job_posting(
        db=db,
        user_id=current_user.id,
        title=payload.title,
        company=payload.company,
        location=payload.location,
        job_type=payload.job_type,
        description=payload.description,
        apply_url=payload.apply_url,
        required_skill_slugs=payload.required_skill_slugs,
    )
    matched = [j for j in list_matched_jobs(db, current_user.id) if j["id"] == job.id]
    return matched[0] if matched else {"id": job.id}


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job_posting(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    job = (
        db.query(JobOpportunity)
        .filter(JobOpportunity.id == job_id, JobOpportunity.user_id == current_user.id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job posting not found or cannot delete benchmark template.")
    db.delete(job)
    db.commit()


@router.post("/{job_id}/apply")
def track_job_application(
    job_id: str,
    payload: JobApplicationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        app = upsert_job_application(
            db=db,
            user_id=current_user.id,
            job_id=job_id,
            status_val=payload.status,
            notes=payload.notes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return {
        "application_id": app.id,
        "job_id": app.job_id,
        "status": app.status,
        "match_score": app.match_score,
        "matched_skills": app.matched_skills,
        "missing_skills": app.missing_skills,
        "notes": app.notes,
    }
