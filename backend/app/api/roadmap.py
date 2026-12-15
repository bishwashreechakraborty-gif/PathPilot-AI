"""Learning Roadmap REST endpoints."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.roadmap import LearningRoadmap
from app.models.user import User
from app.schemas.roadmap import (
    LearningRoadmapOut,
    RoadmapGenerateRequest,
    RoadmapTopicOut,
    RoadmapTopicUpdateRequest,
)
from app.services.roadmap_service import build_or_update_roadmap, update_roadmap_topic_status
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/roadmap", tags=["Learning Roadmap"])


def _serialize_roadmap(rm: LearningRoadmap) -> LearningRoadmapOut:
    return LearningRoadmapOut(
        id=rm.id,
        career_id=rm.career_id,
        career_name=rm.career.name if rm.career else "Software Engineer",
        title=rm.title,
        weekly_hours=rm.weekly_hours,
        target_weeks=rm.target_weeks,
        progress_percentage=rm.progress_percentage,
        topics=[
            RoadmapTopicOut.model_validate(t)
            for t in sorted(rm.topics, key=lambda x: x.order_index)
        ],
        created_at=rm.created_at,
        updated_at=rm.updated_at,
    )


@router.get("", response_model=LearningRoadmapOut)
def get_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapOut:
    roadmap = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics), joinedload(LearningRoadmap.career))
        .filter(LearningRoadmap.user_id == current_user.id)
        .order_by(LearningRoadmap.updated_at.desc())
        .first()
    )
    if not roadmap:
        roadmap = build_or_update_roadmap(db, current_user.id)
        roadmap = (
            db.query(LearningRoadmap)
            .options(joinedload(LearningRoadmap.topics), joinedload(LearningRoadmap.career))
            .filter(LearningRoadmap.id == roadmap.id)
            .first()
        )
    return _serialize_roadmap(roadmap)


@router.post("", response_model=LearningRoadmapOut, status_code=status.HTTP_201_CREATED)
def create_or_regenerate_roadmap(
    payload: RoadmapGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapOut:
    try:
        roadmap = build_or_update_roadmap(
            db=db,
            user_id=current_user.id,
            target_career_id=payload.target_career_id,
            weekly_hours=payload.weekly_hours,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    loaded = (
        db.query(LearningRoadmap)
        .options(joinedload(LearningRoadmap.topics), joinedload(LearningRoadmap.career))
        .filter(LearningRoadmap.id == roadmap.id)
        .first()
    )
    return _serialize_roadmap(loaded)


@router.patch("/topics/{topic_id}", response_model=LearningRoadmapOut)
def patch_roadmap_topic(
    topic_id: str,
    payload: RoadmapTopicUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapOut:
    roadmap = update_roadmap_topic_status(
        db=db,
        user_id=current_user.id,
        topic_id=topic_id,
        new_status=payload.status,
    )
    if not roadmap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap topic not found")
    return _serialize_roadmap(roadmap)
