"""Aggregate ORM model exports for Alembic and services."""

from app.models.advanced import (
    GitHubEvaluation,
    InterviewTurn,
    JobApplication,
    JobOpportunity,
    MockInterview,
    ResumeAnalysis,
    StudyPlanItem,
    UserAchievement,
)
from app.models.career import CareerProfile, CareerSkill, LearningResource, Skill, StudentSkill
from app.models.conversation import Conversation, Message
from app.models.document import Document, DocumentChunk
from app.models.quiz import Question, Quiz, QuizAttempt
from app.models.roadmap import LearningRoadmap, ProgressRecord, Recommendation, RoadmapTopic
from app.models.user import StudentProfile, User

__all__ = [
    "User",
    "StudentProfile",
    "CareerProfile",
    "Skill",
    "CareerSkill",
    "StudentSkill",
    "LearningResource",
    "Document",
    "DocumentChunk",
    "Conversation",
    "Message",
    "Quiz",
    "Question",
    "QuizAttempt",
    "LearningRoadmap",
    "RoadmapTopic",
    "ProgressRecord",
    "Recommendation",
    "ResumeAnalysis",
    "MockInterview",
    "InterviewTurn",
    "GitHubEvaluation",
    "StudyPlanItem",
    "JobOpportunity",
    "JobApplication",
    "UserAchievement",
]
