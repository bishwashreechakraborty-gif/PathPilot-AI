"""Pydantic schemas for Skills, Careers, ML Skill-Gap Analysis, and Recommendations."""


from pydantic import BaseModel, ConfigDict


class SkillOut(BaseModel):
    id: str
    slug: str
    name: str
    category: str
    description: str
    default_study_hours: int
    prerequisite_skill_ids: list[str]
    self_rating: float = 0.0
    assessment_score: float = 0.0
    proficiency_score: float = 0.0
    confidence: float = 0.0
    assessments_count: int = 0


class CareerRequiredSkillOut(BaseModel):
    skill_id: str
    skill_name: str
    category: str
    target_proficiency: float
    importance_weight: float
    is_core: bool


class CareerProfileOut(BaseModel):
    id: str
    slug: str
    name: str
    description: str
    avg_salary_band: str | None = None
    key_focus_areas: list[str]
    required_skills: list[CareerRequiredSkillOut] = []
    match_score: float | None = None


class SkillGapItemOut(BaseModel):
    skill_id: str
    skill_slug: str
    skill_name: str
    category: str
    target_proficiency: float
    student_proficiency: float
    skill_gap: float
    importance_weight: float
    priority_score: float
    is_core: bool
    status: str


class CareerMatchOut(BaseModel):
    career_id: str
    career_slug: str
    career_name: str
    cosine_similarity: float
    readiness_score: float


class ExploratoryClusterOut(BaseModel):
    status: str
    message: str
    sample_count: int
    cluster_id: int | None = None
    cluster_label: str | None = None


class SkillGapAnalysisOut(BaseModel):
    career_id: str
    career_name: str
    readiness_percentage: float
    gaps: list[SkillGapItemOut]
    weak_topics: list[SkillGapItemOut]
    career_matches: list[CareerMatchOut]
    exploratory_clustering: ExploratoryClusterOut


class LearningResourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    resource_type: str
    url: str
    difficulty: str
    estimated_hours: float
    provider: str


class RecommendationOut(BaseModel):
    id: str
    skill_id: str
    skill_name: str
    category: str
    priority_rank: int
    priority_score: float
    skill_gap: float
    estimated_hours: float
    reason: str
    prerequisites: list[str]
    resources: list[dict]
    status: str
