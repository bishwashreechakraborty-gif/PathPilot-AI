"""Student profile and onboarding management endpoints."""

from app.api.auth import serialize_user
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.career import CareerProfile, Skill, StudentSkill
from app.models.user import StudentProfile, User
from app.schemas.auth import ProfileUpdateRequest, UserOut
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("", response_model=UserOut)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    user = (
        db.query(User)
        .options(joinedload(User.profile).joinedload(StudentProfile.target_career))
        .filter(User.id == current_user.id)
        .first()
    )
    return serialize_user(user)


@router.put("", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    """Update student profile, career goal, learning preferences, and initial self-ratings."""
    user = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.id == current_user.id)
        .first()
    )
    profile = user.profile
    if not profile:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)
        db.flush()

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()

    if payload.target_career_id is not None:
        career = db.query(CareerProfile).filter(CareerProfile.id == payload.target_career_id).first()
        if not career:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected career profile does not exist",
            )
        profile.target_career_id = career.id

    if payload.degree_program is not None:
        profile.degree_program = payload.degree_program.strip()
    if payload.current_semester is not None:
        profile.current_semester = payload.current_semester
    if payload.weekly_study_hours is not None:
        profile.weekly_study_hours = payload.weekly_study_hours
    if payload.learning_style is not None:
        profile.learning_style = payload.learning_style
    if payload.preferred_difficulty is not None:
        profile.preferred_difficulty = payload.preferred_difficulty
    if payload.bio is not None:
        profile.bio = payload.bio.strip()
    if payload.onboarding_completed is not None:
        profile.onboarding_completed = payload.onboarding_completed

    if payload.skill_ratings:
        valid_skill_ids = {s.id for s in db.query(Skill.id).all()}
        for item in payload.skill_ratings:
            if item.skill_id not in valid_skill_ids:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unknown skill_id: {item.skill_id}",
                )
            existing_skill = (
                db.query(StudentSkill)
                .filter(
                    StudentSkill.user_id == user.id,
                    StudentSkill.skill_id == item.skill_id,
                )
                .first()
            )
            if existing_skill:
                existing_skill.self_rating = item.self_rating
                # Blend self-rating conservatively if assessments exist; otherwise use capped baseline
                if existing_skill.assessments_count > 0:
                    existing_skill.proficiency_score = round(
                        0.25 * item.self_rating + 0.75 * existing_skill.assessment_score, 2
                    )
                else:
                    existing_skill.proficiency_score = round(min(item.self_rating, 85.0), 2)
            else:
                db.add(
                    StudentSkill(
                        user_id=user.id,
                        skill_id=item.skill_id,
                        self_rating=item.self_rating,
                        assessment_score=0.0,
                        proficiency_score=round(min(item.self_rating, 85.0), 2),
                        confidence=0.2,
                        assessments_count=0,
                    )
                )

    db.commit()
    refreshed = (
        db.query(User)
        .options(joinedload(User.profile).joinedload(StudentProfile.target_career))
        .filter(User.id == user.id)
        .first()
    )
    return serialize_user(refreshed)
