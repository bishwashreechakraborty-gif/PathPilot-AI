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
