"""Pydantic schemas for Learning Roadmap and Topic Progress."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RoadmapGenerateRequest(BaseModel):
    target_career_id: str | None = None
    weekly_hours: int | None = Field(default=None, ge=1, le=60)


class RoadmapTopicUpdateRequest(BaseModel):
    status: str = Field(..., pattern="^(pending|in_progress|completed)$")


class RoadmapTopicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    skill_id: str
    title: str
    description: str
    week_number: int
    order_index: int
    estimated_hours: float
    priority_score: float
    status: str
    prerequisites: list[str]
    resources: list[dict]
    completed_at: datetime | None = None


class LearningRoadmapOut(BaseModel):
    id: str
    career_id: str
    career_name: str
    title: str
    weekly_hours: int
    target_weeks: int
    progress_percentage: float
    topics: list[RoadmapTopicOut]
    created_at: datetime
    updated_at: datetime
