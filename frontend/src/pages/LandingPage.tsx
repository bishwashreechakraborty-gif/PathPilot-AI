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
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: FileSearch,
    title: 'AI Document Intelligence',
    desc: 'Upload lecture PDFs and textbooks. Ask questions with grounded page-level citations powered by ChromaDB & Gemini.',
  },
  {
    icon: GraduationCap,
    title: 'Adaptive AI Quizzes',
    desc: 'Generate difficulty-calibrated MCQs from your own notes or target skills with instant explanations and topic mastery tracking.',
  },
  {
    icon: Compass,
    title: 'ML Skill-Gap Analyzer',
    desc: 'Quantify career readiness across 7 CSE career paths using deterministic scoring, cosine similarity, and content-based ranking.',
  },
  {
    icon: Bot,
    title: 'LangGraph Multi-Agent Mentor',
    desc: 'Six specialized AI agents collaborate through controlled state workflows for tutoring, planning, and progress review.',
  },
  {
    icon: Map,
    title: 'Dynamic Learning Roadmap',
    desc: 'Prerequisite-ordered weekly study plans tailored to your available hours and updated as your quiz performance improves.',
  },
  {
    icon: LineChart,
    title: 'Real-Time Analytics & PDF Reports',
    desc: 'Track study hours, quiz trends, and export downloadable PDF skill and progress reports for mentorship or portfolios.',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      <header className="border-b border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md sticky top-0 z-30 bg-white/75 dark:bg-navy-950/75">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue flex items-center justify-center text-white shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">PathPilot AI</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 left-1/4 w-96 h-96 bg-brand-purple/20 rounded-full blur-3xl" />
          <div className="absolute top-20 right-1/4 w-96 h-96 bg-brand-blue/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-purple/10 border border-brand-purple/30 text-brand-purple dark:text-purple-300 text-xs font-semibold mb-6">
            <ShieldCheck className="h-4 w-4" />
            RAG Academic Assistant • ML Skill-Gap Engine • LangGraph Multi-Agent System
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
            Your Intelligent{' '}
            <span className="bg-gradient-to-r from-brand-purple via-brand-electric to-brand-cyan bg-clip-text text-transparent">
              Academic &amp; Career
            </span>{' '}
            Co-Pilot
          </h1>

          <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Built for Computer Science students preparing for internships and engineering placements.
            Turn lecture PDFs into cited answers, diagnose skill gaps with machine learning, and
            follow a living career roadmap.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link to={user ? '/dashboard' : '/register'} className="btn-primary px-6 py-3.5 text-base">
              Start Your Career Assessment
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3.5 text-base">
              Sign In to Workspace
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-card p-6 hover:border-brand-purple/40 transition">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-brand-purple/20 to-brand-blue/20 flex items-center justify-center text-brand-purple dark:text-blue-400 mb-4">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
