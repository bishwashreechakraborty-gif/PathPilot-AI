"""CareerProfile, Skill, CareerSkill, StudentSkill, and LearningResource ORM models."""

from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, generate_uuid, utc_now


class CareerProfile(Base):
    __tablename__ = "career_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    avg_salary_band: Mapped[str | None] = mapped_column(String(80), nullable=True)
    key_focus_areas: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    students: Mapped[list["StudentProfile"]] = relationship(back_populates="target_career")
    career_skills: Mapped[list["CareerSkill"]] = relationship(
        back_populates="career", cascade="all, delete-orphan"
    )
    roadmaps: Mapped[list["LearningRoadmap"]] = relationship(back_populates="career")


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    prerequisite_skill_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    default_study_hours: Mapped[int] = mapped_column(Integer, default=12, nullable=False)

    career_skills: Mapped[list["CareerSkill"]] = relationship(
        back_populates="skill", cascade="all, delete-orphan"
    )
    student_skills: Mapped[list["StudentSkill"]] = relationship(
        back_populates="skill", cascade="all, delete-orphan"
    )
    resources: Mapped[list["LearningResource"]] = relationship(
        back_populates="skill", cascade="all, delete-orphan"
    )


class CareerSkill(Base):
    __tablename__ = "career_skills"
    __table_args__ = (UniqueConstraint("career_id", "skill_id", name="uq_career_skill"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    career_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("career_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    target_proficiency: Mapped[float] = mapped_column(Float, nullable=False)
    importance_weight: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    is_core: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    career: Mapped["CareerProfile"] = relationship(back_populates="career_skills")
    skill: Mapped["Skill"] = relationship(back_populates="career_skills")


class StudentSkill(Base):
    __tablename__ = "student_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill_id", name="uq_student_skill"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    skill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    self_rating: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    assessment_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    proficiency_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    confidence: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    assessments_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_assessed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="student_skills")
    skill: Mapped["Skill"] = relationship(back_populates="student_skills")


class LearningResource(Base):
    __tablename__ = "learning_resources"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    skill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(50), default="article", nullable=False)
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), default="intermediate", nullable=False)
    estimated_hours: Mapped[float] = mapped_column(Float, default=2.0, nullable=False)
    provider: Mapped[str] = mapped_column(String(120), default="Open Curriculum", nullable=False)

    skill: Mapped["Skill"] = relationship(back_populates="resources")
