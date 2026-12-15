"""Pydantic schemas for AI Quiz Generation and Evaluation."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class QuizGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=120)
    document_id: str | None = None
    skill_id: str | None = None
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    num_questions: int = Field(default=5, ge=3, le=15)


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    prompt: str
    options: list[str]
    topic_tag: str
    order_index: int


class QuizOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    topic: str
    difficulty: str
    question_count: int
    document_id: str | None = None
    skill_id: str | None = None
    generation_mode: str = "local_fallback"
    submitted_attempt_id: str | None = None
    created_at: datetime
    questions: list[QuestionOut]


class QuizSubmitRequest(BaseModel):
    answers: dict[str, int] = Field(default_factory=dict)
    time_taken_seconds: int = Field(default=60, ge=0, le=7200)


class QuestionReviewOut(BaseModel):
    question_id: str
    prompt: str
    options: list[str]
    selected_index: int | None
    correct_index: int
    is_correct: bool
    explanation: str
    topic_tag: str


class QuizSubmitResponse(BaseModel):
    attempt_id: str
    quiz_id: str
    score_percentage: float
    correct_count: int
    total_questions: int
    topic_breakdown: dict[str, dict]
    topic_feedback: str = ""
    review: list[QuestionReviewOut]
    submitted_at: datetime


class QuizHistoryItemOut(BaseModel):
    attempt_id: str
    quiz_id: str
    quiz_title: str
    topic: str
    difficulty: str
    score_percentage: float
    correct_count: int
    total_questions: int
    topic_breakdown: dict[str, dict]
    submitted_at: datetime
