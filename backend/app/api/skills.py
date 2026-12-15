"""Skills, Careers, and ML Skill-Gap Analysis REST endpoints."""


from app.core.security import get_current_user
from app.db.session import get_db
from app.ml.skill_gap import compute_skill_gap_analysis, get_student_skill_map
from app.models.career import CareerProfile, CareerSkill, Skill
from app.models.user import User
from app.schemas.ml import (
    CareerProfileOut,
    CareerRequiredSkillOut,
    SkillGapAnalysisOut,
    SkillOut,
)
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(tags=["Skills & Careers"])


@router.get("/skills", response_model=list[SkillOut])
def list_skills(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SkillOut]:
    skills = db.query(Skill).order_by(Skill.category, Skill.name).all()
    st_map = get_student_skill_map(db, current_user.id)

    results = []
    for sk in skills:
        st = st_map.get(sk.id)
        results.append(
            SkillOut(
                id=sk.id,
                slug=sk.slug,
                name=sk.name,
                category=sk.category,
                description=sk.description,
                default_study_hours=sk.default_study_hours,
                prerequisite_skill_ids=sk.prerequisite_skill_ids,
                self_rating=st.self_rating if st else 0.0,
                assessment_score=st.assessment_score if st else 0.0,
                proficiency_score=st.proficiency_score if st else 0.0,
                confidence=st.confidence if st else 0.0,
                assessments_count=st.assessments_count if st else 0,
            )
        )
    return results


@router.get("/skills/gaps", response_model=SkillGapAnalysisOut)
def get_skill_gaps(
    career_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillGapAnalysisOut:
    try:
        analysis = compute_skill_gap_analysis(db, current_user.id, career_id=career_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return SkillGapAnalysisOut(**analysis)


@router.get("/careers", response_model=list[CareerProfileOut])
def list_careers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CareerProfileOut]:
    careers = (
        db.query(CareerProfile)
        .options(joinedload(CareerProfile.career_skills).joinedload(CareerSkill.skill))
        .order_by(CareerProfile.name)
        .all()
    )
    analysis = compute_skill_gap_analysis(db, current_user.id)
    match_lookup = {m["career_id"]: m["readiness_score"] for m in analysis["career_matches"]}

    out = []
    for c in careers:
        req_skills = [
            CareerRequiredSkillOut(
                skill_id=cs.skill_id,
                skill_name=cs.skill.name,
                category=cs.skill.category,
                target_proficiency=cs.target_proficiency,
                importance_weight=cs.importance_weight,
                is_core=cs.is_core,
            )
            for cs in sorted(c.career_skills, key=lambda x: x.importance_weight, reverse=True)
        ]
        out.append(
            CareerProfileOut(
                id=c.id,
                slug=c.slug,
                name=c.name,
                description=c.description,
                avg_salary_band=c.avg_salary_band,
                key_focus_areas=c.key_focus_areas,
                required_skills=req_skills,
                match_score=match_lookup.get(c.id, 0.0),
            )
        )
    return out
