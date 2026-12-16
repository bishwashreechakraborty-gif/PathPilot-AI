export interface StudentProfile {
  id: string;
  user_id: string;
  target_career_id: string | null;
  target_career_name: string | null;
  degree_program: string;
  current_semester: number;
  weekly_study_hours: number;
  learning_style: 'visual' | 'hands_on' | 'reading' | 'balanced';
  preferred_difficulty: 'beginner' | 'intermediate' | 'advanced';
  bio: string | null;
  onboarding_completed: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  profile: StudentProfile | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
  user: User;
}

export interface CareerProfile {
  id: string;
  slug: string;
  name: string;
  description: string;
  avg_salary_band: string | null;
  key_focus_areas: string[];
  required_skills?: Array<{
    skill_id: string;
    skill_name: string;
    category: string;
    target_proficiency: number;
    importance_weight: number;
    is_core: boolean;
  }>;
  match_score?: number;
}

export interface SkillItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  default_study_hours: number;
  prerequisite_skill_ids: string[];
  self_rating: number;
  assessment_score: number;
  proficiency_score: number;
  confidence: number;
  assessments_count: number;
}

export interface DocumentItem {
  id: string;
  filename: string;
  file_size_bytes: number;
  page_count: number;
  chunk_count: number;
  subject_tag: string | null;
  status: string;
  created_at: string;
}

export interface DocumentChunkPreview {
  id: string;
  chunk_index: number;
  page_number: number;
  token_estimate: number;
  content_preview: string;
}

export interface DocumentDetail extends DocumentItem {
  chunks: DocumentChunkPreview[];
}

export interface Citation {
  document_id: string;
  filename: string;
  page_number: number;
  snippet: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent_name: string | null;
  citations: Citation[];
  trace?: Record<string, unknown> | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  title: string;
  agent_mode: string;
  created_at: string;
  updated_at: string;
  messages?: ChatMessage[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  topic_tag: string;
  order_index: number;
}

export interface QuizDetail {
  id: string;
  title: string;
  topic: string;
  difficulty: string;
  question_count: number;
  document_id: string | null;
  skill_id: string | null;
  generation_mode?: string;
  submitted_attempt_id?: string | null;
  created_at: string;
  questions: QuizQuestion[];
}

export interface QuizSubmitResult {
  attempt_id: string;
  quiz_id: string;
  score_percentage: number;
  correct_count: number;
  total_questions: number;
  topic_breakdown: Record<string, { correct: number; total: number; accuracy: number }>;
  topic_feedback?: string;
  review: Array<{
    question_id: string;
    prompt: string;
    options: string[];
    selected_index: number | null;
    correct_index: number;
    is_correct: boolean;
    explanation: string;
    topic_tag: string;
  }>;
  submitted_at: string;
}

export interface QuizHistoryItem {
  attempt_id: string;
  quiz_id: string;
  quiz_title: string;
  topic: string;
  difficulty: string;
  score_percentage: number;
  correct_count: number;
  total_questions: number;
  topic_breakdown: Record<string, { correct: number; total: number; accuracy: number }>;
  submitted_at: string;
}

export interface SkillGapItem {
  skill_id: string;
  skill_slug: string;
  skill_name: string;
  category: string;
  target_proficiency: number;
  student_proficiency: number;
  skill_gap: number;
  importance_weight: number;
  priority_score: number;
  is_core: boolean;
  status: 'mastered' | 'developing' | 'critical_gap';
}

export interface SkillGapAnalysis {
  career_id: string;
  career_name: string;
  readiness_percentage: number;
  gaps: SkillGapItem[];
  weak_topics: SkillGapItem[];
  career_matches: Array<{
    career_id: string;
    career_slug: string;
    career_name: string;
    cosine_similarity: number;
    readiness_score: number;
  }>;
  exploratory_clustering: {
    status: string;
    message: string;
    sample_count: number;
    cluster_id?: number | null;
    cluster_label?: string | null;
  };
}

export interface RecommendationItem {
  id: string;
  skill_id: string;
  skill_name: string;
  category: string;
  priority_rank: number;
  priority_score: number;
  skill_gap: number;
  estimated_hours: number;
  reason: string;
  prerequisites: string[];
  resources: Array<{
    title: string;
    resource_type: string;
    url: string;
    difficulty: string;
    estimated_hours: number;
    provider: string;
  }>;
  status: 'active' | 'completed' | 'dismissed';
}

export interface RoadmapTopic {
  id: string;
  skill_id: string;
  title: string;
  description: string;
  week_number: number;
  order_index: number;
  estimated_hours: number;
  priority_score: number;
  status: 'pending' | 'in_progress' | 'completed';
  prerequisites: string[];
  resources: Array<{
    title: string;
    resource_type: string;
    url: string;
    provider?: string;
  }>;
  completed_at: string | null;
}

export interface LearningRoadmap {
  id: string;
  career_id: string;
  career_name: string;
  title: string;
  weekly_hours: number;
  target_weeks: number;
  progress_percentage: number;
  topics: RoadmapTopic[];
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  career_readiness: number;
  target_career_name: string | null;
  overall_progress: number;
  documents_count: number;
  quizzes_completed: number;
  average_quiz_score: number;
  completed_topics: number;
  total_topics: number;
  weekly_study_hours_target: number;
  logged_study_hours: number;
  top_gaps: SkillGapItem[];
  upcoming_targets: RoadmapTopic[];
  top_recommendations: RecommendationItem[];
  llm_mode: string;
}

export interface DashboardAnalytics {
  quiz_score_trend: Array<{ date: string; title: string; score: number; topic: string }>;
  skill_proficiency_breakdown: Array<{
    skill: string;
    category: string;
    proficiency: number;
    target: number;
    gap: number;
  }>;
  weekly_activity: Array<{ week: string; hours: number; activities: number }>;
  topic_status_counts: { completed: number; in_progress: number; pending: number };
}

export interface ReadinessDimension {
  key: 'skills' | 'aptitude' | 'projects' | 'interviews';
  label: string;
  score: number;
  weight: number;
  weighted_contribution: number;
  evaluated: boolean;
  evidence: string;
}

export interface CareerReadinessIntelligence {
  career_id: string | null;
  career_name: string;
  overall_readiness_score: number;
  readiness_band: string;
  roadmap_progress: number;
  dimensions: ReadinessDimension[];
  weaknesses: string[];
  top_skill_gaps: SkillGapItem[];
  formula_explanation: string;
}

export interface ResumeAnalysisItem {
  id: string;
  filename: string;
  file_size_bytes: number;
  parsed_sections: {
    skills: string[];
    emails: string[];
    sections_detected: Record<string, string>;
    word_count: number;
    page_count: number;
  };
  job_description: string | null;
  ats_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  recommendations: string[];
  created_at: string;
}

export interface InterviewTurn {
  id: string;
  order_index: number;
  category: string;
  question: string;
  evaluation_rubric: string[];
  student_answer: string | null;
  score: number | null;
  criteria_scores: Record<string, number> | null;
  feedback: string | null;
  improvement_suggestions: string[];
  answered_at: string | null;
}

export interface MockInterview {
  id: string;
  role_title: string;
  interview_type: 'technical' | 'hr' | 'mixed';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  status: 'in_progress' | 'completed';
  overall_score: number | null;
  created_at: string;
  completed_at: string | null;
  turns: InterviewTurn[];
}

export interface GitHubRepoDetail {
  name: string;
  html_url: string;
  language: string;
  stars: number;
  description: string;
  has_readme: boolean;
  has_tests: boolean;
  has_ci: boolean;
  has_license: boolean;
  repo_score: number;
  updated_at: string;
}

export interface GitHubEvaluation {
  id: string;
  github_username: string;
  repos_analyzed: number;
  portfolio_score: number;
  languages_summary: Record<string, number>;
  repo_details: GitHubRepoDetail[];
  strengths: string[];
  improvements: string[];
  created_at: string;
}

export interface StudyPlanItem {
  id: string;
  week_start_date: string;
  day_of_week: number;
  title: string;
  task_type: string;
  skill_id: string | null;
  estimated_minutes: number;
  reason: string;
  resource_title: string | null;
  resource_url: string | null;
  status: 'pending' | 'completed';
  completed_at: string | null;
}

export interface MatchedJobItem {
  id: string;
  title: string;
  company: string;
  location: string;
  job_type: 'internship' | 'full_time' | 'part_time';
  apply_url: string | null;
  description: string;
  required_skill_slugs: string[];
  is_reference_template: boolean;
  is_owner: boolean;
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  explanation: string;
  application_status: string | null;
  application_notes: string | null;
  applied_at: string | null;
}

export interface KnowledgeGraphResponse {
  target_career: { id: string; name: string } | null;
  summary: {
    total_nodes: number;
    total_edges: number;
    skills_count: number;
    projects_count: number;
    resources_count: number;
  };
  nodes: Array<{
    id: string;
    label: string;
    type: 'career' | 'skill' | 'project' | 'resource';
    metadata: Record<string, unknown>;
  }>;
  edges: Array<{
    source: string;
    target: string;
    relation: string;
  }>;
  graph_recommendations: Array<{
    skill_slug: string;
    skill_name: string;
    graph_priority_score: number;
    unlocks_skills: string[];
    hops_to_target_career: number | null;
    reason: string;
  }>;
}

export interface AchievementsResponse {
  current_streak_days: number;
  longest_streak_days: number;
  active_days_count: number;
  xp_points: number;
  earned_count: number;
  total_badges: number;
  badges: Array<{
    slug: string;
    title: string;
    description: string;
    category: string;
    earned: boolean;
    earned_at: string | null;
  }>;
}

export interface ShowcaseResponse {
  platform: {
    name: string;
    version: string;
    environment: string;
    llm_mode: string;
    llm_model: string;
    embedding_backend: string;
    embedding_dimension: number;
    indexed_chunks: number;
    seeded_careers: number;
    seeded_skills: number;
  };
  architecture_pillars: Array<{
    title: string;
    layer: string;
    components: string[];
    summary: string;
  }>;
  evaluation_metrics: Record<string, unknown>;
}
