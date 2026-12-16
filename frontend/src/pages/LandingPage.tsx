import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Compass,
  FileSearch,
  GraduationCap,
  LineChart,
  Map,
  Moon,
  Route as RouteIcon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const CAPABILITIES = [
  {
    index: '01',
    icon: FileSearch,
    title: 'AI Document Intelligence',
    desc: 'Upload lecture PDFs and textbooks. Ask questions with grounded page-level citations powered by ChromaDB and Gemini.',
  },
  {
    index: '02',
    icon: GraduationCap,
    title: 'Adaptive AI Quizzes',
    desc: 'Generate difficulty-calibrated MCQs from your own notes or target skills with instant explanations and topic mastery tracking.',
  },
  {
    index: '03',
    icon: Compass,
    title: 'ML Skill-Gap Analyzer',
    desc: 'Quantify career readiness across 7 CSE career paths using deterministic scoring, cosine similarity, and content-based ranking.',
  },
  {
    index: '04',
    icon: Bot,
    title: 'LangGraph Multi-Agent Mentor',
    desc: 'Six specialized AI agents collaborate through controlled state workflows for tutoring, planning, and progress review.',
  },
  {
    index: '05',
    icon: Map,
    title: 'Dynamic Learning Roadmap',
    desc: 'Prerequisite-ordered weekly study plans tailored to your available hours and updated as your quiz performance improves.',
  },
  {
    index: '06',
    icon: LineChart,
    title: 'Analytics & PDF Reports',
    desc: 'Track real study hours, quiz trends, and export downloadable PDF skill and progress reports for mentorship or portfolios.',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-accent text-accent-ink flex items-center justify-center">
              <RouteIcon className="h-4 w-4" />
            </div>
            <span className="font-semibold text-base tracking-tight text-ink">PathPilot AI</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="pp-btn-secondary py-1.5 px-3 text-xs"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-botanical-gold" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-ink-muted" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            {user ? (
              <Link to="/dashboard" className="pp-btn-primary text-xs sm:text-sm">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="pp-btn-secondary text-xs sm:text-sm">
                  Sign in
                </Link>
                <Link to="/register" className="pp-btn-primary text-xs sm:text-sm">
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Hero */}
        <section className="border-b border-line bg-surface">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-6">
              <p className="pp-eyebrow text-accent-text">
                Personalized Learning &amp; Career Readiness Platform
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.08] text-ink">
                Turn academic notes and assessments into a measurable career plan.
              </h1>
              <p className="text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
                Built for Computer Science students preparing for technical internships and
                engineering roles. Query your lecture PDFs with verified citations, diagnose skill
                gaps with machine learning, and follow a structured weekly roadmap.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={user ? '/dashboard' : '/register'} className="pp-btn-primary px-5 py-2.5">
                  Start Your Career Assessment
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="pp-btn-secondary px-5 py-2.5">
                  Sign in to Workspace
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-line pt-6 lg:pt-0 lg:pl-8 space-y-4">
              <div>
                <p className="pp-eyebrow">Architecture Pillars</p>
                <p className="text-sm font-medium text-ink mt-1">
                  Deterministic analytics paired with bounded LLM workflows
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-4 pt-2 border-t border-line text-xs">
                <div>
                  <dt className="text-ink-faint">Career Tracks</dt>
                  <dd className="text-lg font-semibold text-ink tabular-nums mt-0.5">7 Roles</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">Skill Taxonomy</dt>
                  <dd className="text-lg font-semibold text-ink tabular-nums mt-0.5">21 Skills</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">AI Orchestration</dt>
                  <dd className="text-lg font-semibold text-ink tabular-nums mt-0.5">6 Agents</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">RAG Retrieval</dt>
                  <dd className="text-lg font-semibold text-ink tabular-nums mt-0.5">Page-Cited</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="pp-eyebrow">Platform Capabilities</p>
              <h2 className="text-2xl font-semibold tracking-tight text-ink mt-1">
                Everything needed from lecture notes to placement readiness
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map(({ index, icon: Icon, title, desc }) => (
              <div key={title} className="pp-card p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-9 w-9 rounded-lg bg-subtle border border-line flex items-center justify-center text-accent-text">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-xs text-ink-faint">{index}</span>
                  </div>
                  <h3 className="text-base font-semibold text-ink">{title}</h3>
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-faint">
          <span>PathPilot AI — Academic &amp; Career Development Platform</span>
          <span>React · TypeScript · FastAPI · ChromaDB · LangGraph</span>
        </div>
      </footer>
    </div>
  );
}
