"""Personalized Learning Recommendation REST endpoints."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.ml.recommender import generate_personalized_recommendations, mark_recommendation_completed
from app.models.roadmap import Recommendation
from app.models.user import User
from app.schemas.ml import RecommendationOut
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


def _serialize_rec(rec: Recommendation) -> RecommendationOut:
    return RecommendationOut(
        id=rec.id,
        skill_id=rec.skill_id,
        skill_name=rec.skill.name if rec.skill else "Technical Skill",
        category=rec.skill.category if rec.skill else "General",
        priority_rank=rec.priority_rank,
        priority_score=rec.priority_score,
        skill_gap=rec.skill_gap,
        estimated_hours=rec.estimated_hours,
        reason=rec.reason,
        prerequisites=rec.prerequisites,
        resources=rec.resources,
        status=rec.status,
    )


@router.get("", response_model=list[RecommendationOut])
def get_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RecommendationOut]:
    recs = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.skill))
        .filter(Recommendation.user_id == current_user.id)
        .order_by(Recommendation.priority_rank)
        .all()
    )
    if not recs:
        generated = generate_personalized_recommendations(db, current_user.id, refresh_existing=True)
        recs = (
            db.query(Recommendation)
            .options(joinedload(Recommendation.skill))
            .filter(Recommendation.id.in_([r.id for r in generated]))
            .order_by(Recommendation.priority_rank)
            .all()
        )
    return [_serialize_rec(r) for r in recs]


@router.post("/refresh", response_model=list[RecommendationOut])
def refresh_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RecommendationOut]:
    generated = generate_personalized_recommendations(db, current_user.id, refresh_existing=True)
    recs = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.skill))
        .filter(Recommendation.id.in_([r.id for r in generated]))
        .order_by(Recommendation.priority_rank)
        .all()
    )
    return [_serialize_rec(r) for r in recs]


@router.patch("/{recommendation_id}/complete", response_model=RecommendationOut)
def complete_recommendation(
    recommendation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecommendationOut:
    rec = mark_recommendation_completed(db, current_user.id, recommendation_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found")
    loaded = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.skill))
        .filter(Recommendation.id == rec.id)
        .first()
    )
    return _serialize_rec(loaded)
