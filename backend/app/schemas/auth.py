"""Pydantic schemas for authentication and student profiles."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=8, max_length=128)
    degree_program: str = Field(default="B.Tech CSE", max_length=120)
    current_semester: int = Field(default=5, ge=1, le=12)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class StudentProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    target_career_id: str | None = None
    target_career_name: str | None = None
    degree_program: str
    current_semester: int
    weekly_study_hours: int
    learning_style: str
    preferred_difficulty: str
    bio: str | None = None
    onboarding_completed: bool


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime
    profile: StudentProfileOut | None = None


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserOut


class SkillRatingInput(BaseModel):
    skill_id: str
    self_rating: float = Field(..., ge=0.0, le=100.0)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    target_career_id: str | None = None
    degree_program: str | None = Field(default=None, max_length=120)
    current_semester: int | None = Field(default=None, ge=1, le=12)
    weekly_study_hours: int | None = Field(default=None, ge=1, le=80)
    learning_style: str | None = Field(default=None, pattern="^(visual|hands_on|reading|balanced)$")
    preferred_difficulty: str | None = Field(default=None, pattern="^(beginner|intermediate|advanced)$")
    bio: str | None = Field(default=None, max_length=1000)
    onboarding_completed: bool | None = None
    skill_ratings: list[SkillRatingInput] | None = None
