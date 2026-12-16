"""Adaptive Learning Planner REST endpoints."""

from datetime import datetime

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.planner_service import (
    generate_weekly_study_plan,
    get_weekly_study_plan,
    toggle_study_plan_item,
)
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

router = APIRouter(prefix="/planner", tags=["Adaptive Learning Planner"])


class StudyPlanItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    week_start_date: str
    day_of_week: int
    title: str
    task_type: str
    skill_id: str | None = None
    estimated_minutes: int
    reason: str
    resource_title: str | None = None
    resource_url: str | None = None
    status: str
    completed_at: datetime | None = None


class StudyPlanStatusUpdate(BaseModel):
    status: str = "completed"


@router.get("", response_model=list[StudyPlanItemOut])
def get_study_plan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[StudyPlanItemOut]:
    items = get_weekly_study_plan(db, current_user.id)
    return [StudyPlanItemOut.model_validate(i) for i in items]


@router.post("/generate", response_model=list[StudyPlanItemOut])
def regenerate_study_plan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[StudyPlanItemOut]:
    items = generate_weekly_study_plan(db, current_user.id)
    return [StudyPlanItemOut.model_validate(i) for i in items]


@router.patch("/items/{item_id}", response_model=StudyPlanItemOut)
def update_study_item(
    item_id: str,
    payload: StudyPlanStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StudyPlanItemOut:
    if payload.status not in {"pending", "completed"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status must be 'pending' or 'completed'.")
    item = toggle_study_plan_item(db, current_user.id, item_id, payload.status)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Planner item not found")
    return StudyPlanItemOut.model_validate(item)
