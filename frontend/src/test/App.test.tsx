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
});
