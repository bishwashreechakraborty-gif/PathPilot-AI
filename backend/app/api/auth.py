"""Authentication REST endpoints: register, login, current user."""

from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.db.session import get_db
from app.models.user import StudentProfile, User
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    RegisterRequest,
    StudentProfileOut,
    UserOut,
)
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/auth", tags=["Authentication"])


def serialize_user(user: User) -> UserOut:
    profile_out = None
    if user.profile:
        profile_out = StudentProfileOut(
            id=user.profile.id,
            user_id=user.profile.user_id,
            target_career_id=user.profile.target_career_id,
            target_career_name=user.profile.target_career.name if user.profile.target_career else None,
            degree_program=user.profile.degree_program,
            current_semester=user.profile.current_semester,
            weekly_study_hours=user.profile.weekly_study_hours,
            learning_style=user.profile.learning_style,
            preferred_difficulty=user.profile.preferred_difficulty,
            bio=user.profile.bio,
            onboarding_completed=user.profile.onboarding_completed,
        )
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        profile=profile_out,
    )


@router.post("/register", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
def register_student(
    request: Request,
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Register a new student account and initialize their profile."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role="student",
        is_active=True,
    )
    db.add(user)
    db.flush()

    profile = StudentProfile(
        user_id=user.id,
        degree_program=payload.degree_program.strip(),
        current_semester=payload.current_semester,
    )
    db.add(profile)
    db.commit()

    user = (
        db.query(User)
        .options(joinedload(User.profile).joinedload(StudentProfile.target_career))
        .filter(User.id == user.id)
        .first()
    )

    settings = get_settings()
    token = create_access_token(subject=user.id, role=user.role)
    return AuthTokenResponse(
        access_token=token,
        expires_in_minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
        user=serialize_user(user),
    )


@router.post("/login", response_model=AuthTokenResponse)
@limiter.limit("20/minute")
def login_student(
    request: Request,
    payload: LoginRequest,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Authenticate an existing student and issue a JWT token."""
    normalized_email = payload.email.strip().lower()
    user = (
        db.query(User)
        .options(joinedload(User.profile).joinedload(StudentProfile.target_career))
        .filter(User.email == normalized_email)
        .first()
    )
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    settings = get_settings()
    token = create_access_token(subject=user.id, role=user.role)
    return AuthTokenResponse(
        access_token=token,
        expires_in_minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
        user=serialize_user(user),
    )


@router.get("/me", response_model=UserOut)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    """Return the authenticated student's account and profile."""
    user = (
        db.query(User)
        .options(joinedload(User.profile).joinedload(StudentProfile.target_career))
        .filter(User.id == current_user.id)
        .first()
    )
    return serialize_user(user)
