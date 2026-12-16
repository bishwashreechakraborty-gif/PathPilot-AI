import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { DashboardPage } from '../pages/DashboardPage';
import { DocumentsPage } from '../pages/DocumentsPage';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { QuizzesPage } from '../pages/QuizzesPage';
import { RegisterPage } from '../pages/RegisterPage';
import { SettingsPage } from '../pages/SettingsPage';
import { ReadinessPage } from '../pages/ReadinessPage';
import { ResumeAnalyzerPage } from '../pages/ResumeAnalyzerPage';
import { MockInterviewPage } from '../pages/MockInterviewPage';
import { GitHubEvaluatorPage } from '../pages/GitHubEvaluatorPage';
import { PlannerPage } from '../pages/PlannerPage';
import { JobMatcherPage } from '../pages/JobMatcherPage';
import { KnowledgeGraphPage } from '../pages/KnowledgeGraphPage';
import { AchievementsPage } from '../pages/AchievementsPage';
import { ShowcasePage } from '../pages/ShowcasePage';

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('PathPilot AI Redesigned Frontend Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.restoreAllMocks();
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  it('defaults to light mode when no saved theme exists and persists dark toggle', () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({}), { status: 401 }))));
    renderWithProviders(<LandingPage />);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('pathpilot_theme')).toBe('light');

    const toggle = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pathpilot_theme')).toBe('dark');
  });

  it('restores saved dark theme preference on reload', () => {
    localStorage.setItem('pathpilot_theme', 'dark');
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({}), { status: 401 }))));
    renderWithProviders(<LandingPage />);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('renders LandingPage with editorial hero and capability cards', () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({}), { status: 401 }))));
    renderWithProviders(<LandingPage />);

    expect(screen.getByText('PathPilot AI')).toBeInTheDocument();
    expect(screen.getByText(/AI Document Intelligence/i)).toBeInTheDocument();
    expect(screen.getByText(/ML Skill-Gap Analyzer/i)).toBeInTheDocument();
    expect(screen.getByText(/Start Your Career Assessment/i)).toBeInTheDocument();
  });

  it('supports password visibility toggle on LoginPage and RegisterPage', () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({}), { status: 401 }))));
    renderWithProviders(<LoginPage />);

    const pwInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(pwInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(pwInput.type).toBe('text');

    renderWithProviders(<RegisterPage />);
    expect(screen.getByText(/Create Student Account/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Aarav Patel/i)).toBeInTheDocument();
  });

  it('renders DashboardPage with live summary KPIs from backend', async () => {
    const mockSummary = {
      career_readiness: 68.5,
      target_career_name: 'AI Engineer',
      overall_progress: 55.0,
      documents_count: 2,
      quizzes_completed: 3,
      average_quiz_score: 82.0,
      completed_topics: 4,
      total_topics: 10,
      weekly_study_hours_target: 12,
      logged_study_hours: 9.5,
      top_gaps: [
        {
          skill_id: 's1',
          skill_slug: 'nlp-rag',
          skill_name: 'LLMs, Embeddings & RAG Systems',
          category: 'Generative AI',
          target_proficiency: 88,
          student_proficiency: 60,
          skill_gap: 28,
          importance_weight: 1.45,
          priority_score: 55.3,
          is_core: true,
          status: 'critical_gap',
        },
      ],
      upcoming_targets: [],
      top_recommendations: [],
      llm_mode: 'local_fallback',
    };

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/dashboard/summary')) {
          return Promise.resolve(new Response(JSON.stringify(mockSummary), { status: 200 }));
        }
        if (url.includes('/quizzes/history')) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        if (url.includes('/skills/gaps')) {
          return Promise.resolve(new Response(JSON.stringify({ career_matches: [] }), { status: 200 }));
        }
        return Promise.resolve(new Response(JSON.stringify({}), { status: 401 }));
      })
    );

    renderWithProviders(<DashboardPage />);
    await waitFor(() => {
      expect(screen.getByText('68.5%')).toBeInTheDocument();
      expect(screen.getByText('82%')).toBeInTheDocument();
      expect(screen.getByText('LLMs, Embeddings & RAG Systems')).toBeInTheDocument();
    });
  });

  it('renders DocumentsPage, opens chunk preview modal, and opens delete confirmation', async () => {
    const docs = [
      {
        id: 'doc-1',
        filename: 'distributed_systems.pdf',
        file_size_bytes: 20480,
        page_count: 3,
        chunk_count: 5,
        subject_tag: 'Systems',
        status: 'processed',
        created_at: new Date().toISOString(),
      },
    ];
    const docDetail = {
      ...docs[0],
      chunks: [
        {
          id: 'c1',
          chunk_index: 0,
          page_number: 1,
          token_estimate: 42,
          content_preview: 'Raft consensus separates leader election and log replication.',
        },
      ],
    };

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/documents/doc-1')) {
          return Promise.resolve(new Response(JSON.stringify(docDetail), { status: 200 }));
        }
        if (url.includes('/documents')) {
          return Promise.resolve(new Response(JSON.stringify(docs), { status: 200 }));
        }
        return Promise.resolve(new Response(JSON.stringify({}), { status: 401 }));
      })
    );

    renderWithProviders(<DocumentsPage />);
    await waitFor(() => {
      expect(screen.getByText('distributed_systems.pdf')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Preview Chunks/i }));
    await waitFor(() => {
      expect(screen.getByText(/Raft consensus separates leader election/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Close preview'));
    fireEvent.click(screen.getByRole('button', { name: /Delete/i }));
    expect(screen.getByText('Delete Document?')).toBeInTheDocument();
  });

  it('filters skills and switches theme on SettingsPage', async () => {
    const skills = Array.from({ length: 21 }, (_, idx) => ({
      id: `sk-${idx}`,
      slug: `skill-${idx}`,
      name: idx === 20 ? 'Threat Analysis & Incident Response' : `Technical Skill ${idx + 1}`,
      category: idx === 20 ? 'Cybersecurity' : 'Core CS',
      description: 'Skill description',
      default_study_hours: 12,
      prerequisite_skill_ids: [],
      self_rating: 50,
      assessment_score: 0,
      proficiency_score: 50,
      confidence: 0.2,
      assessments_count: 0,
    }));

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/careers')) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        if (url.includes('/skills')) {
          return Promise.resolve(new Response(JSON.stringify(skills), { status: 200 }));
        }
        return Promise.resolve(new Response(JSON.stringify({}), { status: 401 }));
      })
    );

    renderWithProviders(<SettingsPage />);
    await waitFor(() => {
      expect(screen.getByText(/21 Skills/i)).toBeInTheDocument();
      expect(screen.getByText('Threat Analysis & Incident Response')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Search skills'), { target: { value: 'Threat' } });
    expect(screen.getByText('Threat Analysis & Incident Response')).toBeInTheDocument();
    expect(screen.queryByText('Technical Skill 1')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Dark Mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('generates and submits a quiz on QuizzesPage', async () => {
    const quiz = {
      id: 'q-1',
      title: 'Python (Intermediate Assessment)',
      topic: 'Python',
      difficulty: 'intermediate',
      question_count: 1,
      document_id: null,
      skill_id: null,
      generation_mode: 'local_fallback',
      created_at: new Date().toISOString(),
      questions: [
        {
          id: 'qq-1',
          prompt: 'What is dict lookup average complexity?',
          options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
          topic_tag: 'Python',
          order_index: 0,
        },
      ],
    };
    const submitRes = {
      attempt_id: 'att-1',
      quiz_id: 'q-1',
      score_percentage: 100,
      correct_count: 1,
      total_questions: 1,
      topic_breakdown: { Python: { correct: 1, total: 1, accuracy: 100 } },
      topic_feedback: 'Strongest topic: Python (100% accuracy).',
      review: [
        {
          question_id: 'qq-1',
          prompt: 'What is dict lookup average complexity?',
          options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
          selected_index: 0,
          correct_index: 0,
          is_correct: true,
          explanation: 'Hash table lookup is O(1) average.',
          topic_tag: 'Python',
        },
      ],
      submitted_at: new Date().toISOString(),
    };

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/quizzes/generate')) {
          return Promise.resolve(new Response(JSON.stringify(quiz), { status: 201 }));
        }
        if (url.includes('/quizzes/q-1/submit')) {
          return Promise.resolve(new Response(JSON.stringify(submitRes), { status: 200 }));
        }
        if (url.includes('/skills') || url.includes('/documents') || url.includes('/quizzes/history')) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        return Promise.resolve(new Response(JSON.stringify({}), { status: 401 }));
      })
    );

    renderWithProviders(<QuizzesPage />);
    fireEvent.click(screen.getByRole('button', { name: /Generate Quiz/i }));

    await waitFor(() => {
      expect(screen.getByText(/What is dict lookup average complexity/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /A\./i }));
    fireEvent.click(screen.getByRole('button', { name: /Submit Assessment/i }));

    await waitFor(() => {
      expect(screen.getByText(/Score: 100%/i)).toBeInTheDocument();
      expect(screen.getByText(/Hash table lookup is O\(1\) average/i)).toBeInTheDocument();
    });
  });

  it('renders ReadinessPage, AchievementsPage, and ShowcasePage from live API responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/readiness')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                career_id: 'c1',
                career_name: 'AI Engineer',
                overall_readiness_score: 74.2,
                readiness_band: 'Placement Ready',
                roadmap_progress: 60,
                dimensions: [
                  {
                    key: 'skills',
                    label: 'Technical Skills',
                    score: 78,
                    weight: 0.4,
                    weighted_contribution: 31.2,
                    evaluated: true,
                    evidence: 'Matched 6 core skills',
                  },
                ],
                weaknesses: ['Complete one GitHub scan'],
                top_skill_gaps: [],
                formula_explanation: 'Weighted composite formula',
              }),
              { status: 200 }
            )
          );
        }
        if (url.includes('/achievements')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                current_streak_days: 4,
                longest_streak_days: 7,
                active_days_count: 10,
                xp_points: 450,
                earned_count: 3,
                total_badges: 8,
                badges: [
                  {
                    slug: 'first-quiz',
                    title: 'First Diagnostic',
                    description: 'Completed your first diagnostic quiz.',
                    category: 'Assessment',
                    earned: true,
                    earned_at: '2026-10-01T10:00:00Z',
                  },
                ],
              }),
              { status: 200 }
            )
          );
        }
        if (url.includes('/showcase')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                platform: {
                  name: 'PathPilot AI',
                  version: '2.0.0',
                  environment: 'development',
                  llm_mode: 'deterministic_fallback',
                  llm_model: 'gemini-2.5-flash',
                  embedding_backend: 'offline-hash-384',
                  embedding_dimension: 384,
                  indexed_chunks: 24,
                  seeded_careers: 7,
                  seeded_skills: 21,
                },
                architecture_pillars: [
                  {
                    title: 'RAG Pipeline',
                    layer: 'AI / Vector',
                    components: ['PyMuPDF', 'ChromaDB'],
                    summary: 'Grounded citations with untrusted document isolation.',
                  },
                ],
                evaluation_metrics: { recall_at_3: 0.91 },
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response(JSON.stringify({}), { status: 401 }));
      })
    );

    renderWithProviders(<ReadinessPage />);
    await waitFor(() => {
      expect(screen.getByText(/74\.2%/i)).toBeInTheDocument();
      expect(screen.getByText(/Placement Ready/i)).toBeInTheDocument();
    });

    renderWithProviders(<AchievementsPage />);
    await waitFor(() => {
      expect(screen.getByText('First Diagnostic')).toBeInTheDocument();
      expect(screen.getByText('450')).toBeInTheDocument();
    });

    renderWithProviders(<ShowcasePage />);
    await waitFor(() => {
      expect(screen.getByText(/PathPilot AI Technical Showcase/i)).toBeInTheDocument();
      expect(screen.getByText(/RAG Pipeline/i)).toBeInTheDocument();
    });
  });

  it('renders ResumeAnalyzerPage, MockInterviewPage, GitHubEvaluatorPage, PlannerPage, JobMatcherPage, and KnowledgeGraphPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/resumes')) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        if (url.includes('/interviews')) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        if (url.includes('/github/history')) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        if (url.includes('/planner')) {
          return Promise.resolve(
            new Response(
              JSON.stringify([
                {
                  id: 'sp-1',
                  week_start_date: '2026-12-14',
                  day_of_week: 1,
                  title: 'Review FastAPI Dependency Injection',
                  task_type: 'study',
                  skill_id: 'fastapi',
                  estimated_minutes: 45,
                  reason: 'Closes backend API design gap.',
                  resource_title: 'FastAPI Docs',
                  resource_url: 'https://fastapi.tiangolo.com',
                  status: 'pending',
                  completed_at: null,
                },
              ]),
              { status: 200 }
            )
          );
        }
        if (url.includes('/jobs')) {
          return Promise.resolve(
            new Response(
              JSON.stringify([
                {
                  id: 'job-1',
                  title: 'Backend Developer Intern',
                  company: 'Benchmark Role',
                  location: 'Remote',
                  job_type: 'internship',
                  apply_url: null,
                  description: 'FastAPI and SQL',
                  required_skill_slugs: ['python', 'sql'],
                  is_reference_template: true,
                  is_owner: false,
                  match_score: 80.0,
                  matched_skills: ['python'],
                  missing_skills: ['sql'],
                  explanation: 'Strong Python foundation; build SQL indexing depth.',
                  application_status: null,
                  application_notes: null,
                  applied_at: null,
                },
              ]),
              { status: 200 }
            )
          );
        }
        if (url.includes('/knowledge-graph')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                target_career: { id: 'c1', name: 'Backend Developer' },
                summary: {
                  total_nodes: 12,
                  total_edges: 18,
                  skills_count: 6,
                  projects_count: 1,
                  resources_count: 4,
                },
                nodes: [
                  { id: 'career:backend', label: 'Backend Developer', type: 'career', metadata: {} },
                ],
                edges: [],
                graph_recommendations: [
                  {
                    skill_slug: 'sql',
                    skill_name: 'SQL & Relational Databases',
                    graph_priority_score: 88.5,
                    unlocks_skills: ['System Design'],
                    hops_to_target_career: 1,
                    reason: 'Required foundation for data-intensive APIs.',
                  },
                ],
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response(JSON.stringify({}), { status: 401 }));
      })
    );

    renderWithProviders(<ResumeAnalyzerPage />);
    await waitFor(() => {
      expect(screen.getByText(/PDF Resume Parsing & ATS Matcher/i)).toBeInTheDocument();
    });

    renderWithProviders(<MockInterviewPage />);
    await waitFor(() => {
      expect(screen.getByText(/Start New Interview Session/i)).toBeInTheDocument();
    });

    renderWithProviders(<GitHubEvaluatorPage />);
    await waitFor(() => {
      expect(screen.getByText(/Live Repository Engineering Audit/i)).toBeInTheDocument();
    });

    renderWithProviders(<PlannerPage />);
    await waitFor(() => {
      expect(screen.getByText(/Review FastAPI Dependency Injection/i)).toBeInTheDocument();
    });

    renderWithProviders(<JobMatcherPage />);
    await waitFor(() => {
      expect(screen.getByText(/Backend Developer Intern/i)).toBeInTheDocument();
    });

    renderWithProviders(<KnowledgeGraphPage />);
    await waitFor(() => {
      expect(screen.getByText(/SQL & Relational Databases/i)).toBeInTheDocument();
    });
  });
});
