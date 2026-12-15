import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Sparkles,
  Target,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { DashboardSummary } from '../types';

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardSummary>('/dashboard/summary')
      .then(setSummary)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 glass-card bg-slate-200/50 dark:bg-navy-800/50" />
        ))}
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="glass-card p-6 text-rose-500">
        {error || 'Unable to load dashboard summary.'}
      </div>
    );
  }

  const kpis = [
    {
      label: 'Career Readiness',
      value: `${summary.career_readiness}%`,
      sub: summary.target_career_name || 'Select a target role',
      icon: Target,
      accent: 'from-brand-purple to-brand-blue',
    },
    {
      label: 'Roadmap Progress',
      value: `${summary.completed_topics} / ${summary.total_topics}`,
      sub: `${summary.overall_progress}% overall progress`,
      icon: BookOpen,
      accent: 'from-blue-600 to-cyan-500',
    },
    {
      label: 'Quiz Performance',
      value: `${summary.average_quiz_score}%`,
      sub: `${summary.quizzes_completed} assessments completed`,
      icon: GraduationCap,
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Study & Notes',
      value: `${summary.logged_study_hours}h`,
      sub: `${summary.documents_count} PDFs • Goal ${summary.weekly_study_hours_target}h/wk`,
      icon: FileText,
      accent: 'from-amber-500 to-orange-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Student Readiness Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live metrics computed from your stored assessments, documents, and roadmap progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-slate-200/70 dark:bg-navy-800 text-slate-700 dark:text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-brand-purple" />
            AI Mode: {summary.llm_mode === 'gemini_live' ? 'Gemini Live' : 'Local Fallback'}
          </span>
          <button
            onClick={() => api.downloadBlob('/reports/progress', 'pathpilot_progress_report.pdf')}
            className="btn-secondary text-xs py-2"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent }) => (
          <div key={label} className="glass-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
              <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center text-white`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-3">{value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{sub}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/assistant" className="glass-card p-5 hover:border-brand-purple/50 transition group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-brand-purple/15 text-brand-purple flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Ask AI Tutor &amp; Agents</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Cited RAG answers from your PDFs</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
        </Link>

        <Link to="/quizzes" className="glass-card p-5 hover:border-brand-blue/50 transition group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-brand-blue/15 text-brand-blue flex items-center justify-center">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Take Diagnostic Quiz</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Calibrate proficiency &amp; gaps</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
        </Link>

        <Link to="/documents" className="glass-card p-5 hover:border-emerald-500/50 transition group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Upload Lecture PDFs</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Index notes into ChromaDB</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
        </Link>
      </div>

      {/* Main Grid: Top Skill Gaps + Upcoming Roadmap Targets + Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Priority Skill Gaps</h2>
            <Link to="/skill-gap" className="text-xs text-brand-purple dark:text-blue-400 font-medium hover:underline">
              Full ML Analysis →
            </Link>
          </div>
          <div className="space-y-4">
            {summary.top_gaps.map((g) => (
              <div key={g.skill_id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{g.skill_name}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {g.student_proficiency.toFixed(0)}% / {g.target_proficiency.toFixed(0)}% (Gap {g.skill_gap.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-purple to-brand-blue"
                    style={{ width: `${Math.min(100, (g.student_proficiency / Math.max(g.target_proficiency, 1)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Upcoming Learning Targets</h2>
            <Link to="/roadmap" className="text-xs text-brand-purple dark:text-blue-400 font-medium hover:underline">
              Open Roadmap →
            </Link>
          </div>
          {summary.upcoming_targets.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-emerald-500 py-6">
              <CheckCircle2 className="h-5 w-5" />
              All current roadmap topics completed!
            </div>
          ) : (
            <div className="space-y-3">
              {summary.upcoming_targets.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-800/50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-purple dark:text-blue-400">
                      Week {t.week_number} • {t.estimated_hours}h
                    </span>
                    <p className="text-sm font-medium truncate">{t.title}</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-200 dark:bg-navy-900 capitalize shrink-0">
                    {t.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Explainable Learning Recommendations</h2>
          <Link to="/skill-gap" className="text-xs text-brand-purple dark:text-blue-400 font-medium hover:underline">
            Manage Recommendations →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {summary.top_recommendations.map((rec) => (
            <div key={rec.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-brand-purple dark:text-blue-400">
                  #{rec.priority_rank} • {rec.category}
                </span>
                <span className="text-xs text-slate-500">{rec.estimated_hours}h est.</span>
              </div>
              <h3 className="font-semibold text-sm">{rec.skill_name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {rec.reason}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
