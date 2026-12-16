"""Smart Job & Internship Matcher: real profile-to-posting matching and application tracking."""

import re

from app.db.base import utc_now
from app.models.advanced import JobApplication, JobOpportunity
from app.models.career import Skill, StudentSkill
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload


def _infer_skills_from_description(description: str, all_skills: list[Skill]) -> list[str]:
    lower = description.lower()
    matched_slugs: list[str] = []
    for sk in all_skills:
        slug_words = sk.slug.replace("-", " ")
        if slug_words in lower or sk.name.lower() in lower:
            matched_slugs.append(sk.slug)
        else:
            # Check core keyword parts (length >= 4)
            parts = [p for p in re.split(r"[\s,/&-]+", sk.name.lower()) if len(p) >= 4]
            if any(re.search(rf"\b{re.escape(p)}\b", lower) for p in parts[:2]):
                matched_slugs.append(sk.slug)
    return list(dict.fromkeys(matched_slugs)) or ["python", "dsa", "git-devops"]


def _score_job_against_student(
    job: JobOpportunity,
    skills_by_slug: dict[str, Skill],
    student_skills: dict[str, StudentSkill],
) -> dict:
    req_slugs = job.required_skill_slugs or []
    matched: list[str] = []
    missing: list[str] = []
    prof_sum = 0.0

    for slug in req_slugs:
        sk = skills_by_slug.get(slug)
        if not sk:
            continue
        st = student_skills.get(sk.id)
        prof = float(st.proficiency_score) if st else 0.0
        if prof >= 60.0:
            matched.append(sk.name)
        else:
            missing.append(sk.name)
        prof_sum += min(100.0, prof)

    match_score = round(prof_sum / len(req_slugs), 1) if req_slugs else 0.0
    if not req_slugs:
        explanation = "No required skills tagged for this role."
    else:
        explanation = (
            f"Meets {len(matched)}/{len(req_slugs)} required role skills at >=60% proficiency; "
            + (f"priority gaps: {', '.join(missing[:3])}." if missing else "strong overall alignment.")
        )

    return {
        "match_score": match_score,
        "matched_skills": matched,
        "missing_skills": missing,
        "explanation": explanation,
    }


def list_matched_jobs(db: Session, user_id: str) -> list[dict]:
    skills = db.query(Skill).all()
    skills_by_slug = {s.slug: s for s in skills}
    st_rows = db.query(StudentSkill).filter(StudentSkill.user_id == user_id).all()
    student_skills = {r.skill_id: r for r in st_rows}

    jobs = (
        db.query(JobOpportunity)
        .filter(or_(JobOpportunity.user_id == user_id, JobOpportunity.is_reference_template.is_(True)))
        .order_by(JobOpportunity.is_reference_template.asc(), JobOpportunity.created_at.desc())
        .all()
    )
    apps = {
        a.job_id: a
        for a in db.query(JobApplication).filter(JobApplication.user_id == user_id).all()
    }

    results: list[dict] = []
    for job in jobs:
        scoring = _score_job_against_student(job, skills_by_slug, student_skills)
        app = apps.get(job.id)
        results.append(
            {
                "id": job.id,
                "title": job.title,
                "company": job.company,
                "location": job.location,
                "job_type": job.job_type,
                "apply_url": job.apply_url,
                "description": job.description,
                "required_skill_slugs": job.required_skill_slugs,
                "is_reference_template": job.is_reference_template,
                "is_user_owned": job.user_id == user_id,
                "match_score": scoring["match_score"],
                "matched_skills": scoring["matched_skills"],
                "missing_skills": scoring["missing_skills"],
                "explanation": scoring["explanation"],
                "application_status": app.status if app else None,
                "application_id": app.id if app else None,
                "notes": app.notes if app else None,
            }
        )

    results.sort(key=lambda r: r["match_score"], reverse=True)
    return results


def create_user_job_posting(
    db: Session,
    user_id: str,
    title: str,
    company: str,
    location: str,
    job_type: str,
    description: str,
    apply_url: str | None = None,
    required_skill_slugs: list[str] | None = None,
) -> JobOpportunity:
    all_skills = db.query(Skill).all()
    valid_slugs = {s.slug for s in all_skills}
    if required_skill_slugs:
        slugs = [s for s in required_skill_slugs if s in valid_slugs]
    else:
        slugs = _infer_skills_from_description(description, all_skills)

    job = JobOpportunity(
        user_id=user_id,
        title=title.strip(),
        company=company.strip(),
        location=location.strip() or "Remote / Hybrid",
        job_type=job_type,
        apply_url=apply_url.strip() if apply_url else None,
        description=description.strip(),
        required_skill_slugs=slugs,
        is_reference_template=False,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def upsert_job_application(
    db: Session,
    user_id: str,
    job_id: str,
    status_val: str,
    notes: str | None = None,
) -> JobApplication:
    job = (
        db.query(JobOpportunity)
        .filter(
            JobOpportunity.id == job_id,
            or_(JobOpportunity.user_id == user_id, JobOpportunity.is_reference_template.is_(True)),
        )
        .first()
    )
    if not job:
        raise ValueError("Job posting not found")

    skills = db.query(Skill).all()
    skills_by_slug = {s.slug: s for s in skills}
    st_rows = db.query(StudentSkill).filter(StudentSkill.user_id == user_id).all()
    student_skills = {r.skill_id: r for r in st_rows}
    scoring = _score_job_against_student(job, skills_by_slug, student_skills)

    app = (
        db.query(JobApplication)
        .filter(JobApplication.user_id == user_id, JobApplication.job_id == job_id)
        .first()
    )
    if not app:
        app = JobApplication(
            user_id=user_id,
            job_id=job_id,
            status=status_val,
            match_score=scoring["match_score"],
            matched_skills=scoring["matched_skills"],
            missing_skills=scoring["missing_skills"],
            notes=notes,
            applied_at=utc_now() if status_val in {"applied", "interviewing", "offer"} else None,
        )
        db.add(app)
    else:
        app.status = status_val
        app.match_score = scoring["match_score"]
        app.matched_skills = scoring["matched_skills"]
        app.missing_skills = scoring["missing_skills"]
        if notes is not None:
            app.notes = notes
        if status_val in {"applied", "interviewing", "offer"} and not app.applied_at:
            app.applied_at = utc_now()

    db.commit()
    return (
        db.query(JobApplication)
        .options(joinedload(JobApplication.job))
        .filter(JobApplication.id == app.id)
        .first()
    )
