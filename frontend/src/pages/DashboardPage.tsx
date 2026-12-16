import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  GraduationCap,
  Map,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { DashboardSummary, QuizHistoryItem, SkillGapAnalysis } from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentQuizzes, setRecentQuizzes] = useState<QuizHistoryItem[]>([]);
  const [careerMatches, setCareerMatches] = useState<SkillGapAnalysis['career_matches']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get<DashboardSummary>('/dashboard/summary'),
      api.get<QuizHistoryItem[]>('/quizzes/history?limit=4'),
      api.get<SkillGapAnalysis>('/skills/gaps'),
    ])
      .then(([sumRes, quizRes, gapRes]) => {
        if (!active) return;
        if (sumRes.status === 'fulfilled') {
          setSummary(sumRes.value);
        } else {
          const reason = sumRes.reason;
          setError(reason instanceof ApiError ? reason.detail : 'Failed to load dashboard');
        }
        if (quizRes.status === 'fulfilled' && Array.isArray(quizRes.value)) {
          setRecentQuizzes(quizRes.value);
        }
        if (gapRes.status === 'fulfilled' && gapRes.value?.career_matches) {
          setCareerMatches(gapRes.value.career_matches.slice(0, 3));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadPdf = async () => {
    try {
      await api.downloadBlob('/reports/progress', 'pathpilot_progress_report.pdf');
      showToast('Downloaded progress report PDF.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Failed to download PDF report', 'error');
    }
  };

  if (loading) return <PageSkeleton rows={4} />;

  if (error || !summary) {
    return (
      <div className="pp-card p-6 border-status-danger-border text-sm text-status-danger">
        {error || 'Unable to load dashboard summary.'}
      </div>
    );
  }

  const firstName = user?.full_name?.split(' ')[0] || 'Student';
  const roadmapPct = summary.total_topics > 0
    ? Math.round((summary.completed_topics / summary.total_topics) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description={`Tracking your readiness for ${summary.target_career_name || 'your target engineering role'} using verified assessments, study hours, and roadmap completion.`}
        actions={
          <>
            <Badge tone={summary.llm_mode === 'gemini_live' ? 'success' : 'neutral'}>
              {summary.llm_mode === 'gemini_live' ? 'Gemini Live' : 'Local Fallback Mode'}
            </Badge>
            <button onClick={() => void handleDownloadPdf()} className="pp-btn-secondary text-xs">
              <Download className="h-3.5 w-3.5" />
              Export Progress PDF
            </button>
          </>
        }
      />

      {/* Unified Editorial Metrics Bar */}
      <section className="pp-card overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line">
          <div className="p-5 space-y-1.5">
            <p className="pp-eyebrow">Career Readiness</p>
            <p className="pp-kpi">{summary.career_readiness}%</p>
            <p className="text-xs text-ink-muted truncate">
              {summary.target_career_name || 'Select a target role'}
            </p>
          </div>
          <div className="p-5 space-y-1.5 border-l border-line lg:border-l-0">
            <p className="pp-eyebrow">Roadmap Milestones</p>
            <p className="pp-kpi">
              {summary.completed_topics}
              <span className="text-base font-normal text-ink-faint"> / {summary.total_topics}</span>
            </p>
            <p className="text-xs text-ink-muted">{roadmapPct}% topics completed</p>
          </div>
          <div className="p-5 space-y-1.5">
            <p className="pp-eyebrow">Quiz Average</p>
            <p className="pp-kpi">{summary.average_quiz_score}%</p>
            <p className="text-xs text-ink-muted">
              {summary.quizzes_completed} {summary.quizzes_completed === 1 ? 'assessment' : 'assessments'}
            </p>
          </div>
          <div className="p-5 space-y-1.5 border-l border-line lg:border-l-0">
            <p className="pp-eyebrow">Logged Study Effort</p>
            <p className="pp-kpi">{summary.logged_study_hours}h</p>
            <p className="text-xs text-ink-muted">
              {summary.documents_count} PDFs · Goal {summary.weekly_study_hours_target}h/wk
            </p>
          </div>
        </div>
      </section>

      {/* Quick Navigation Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            to: '/assistant',
            icon: Bot,
            title: 'AI Academic Tutor',
            sub: 'Cited Q&A & multi-agent workflows',
          },
          {
            to: '/documents',
            icon: FileText,
            title: 'Study Documents',
            sub: `${summary.documents_count} indexed PDFs`,
          },
          {
            to: '/quizzes',
            icon: GraduationCap,
            title: 'Diagnostic Quiz',
            sub: 'Calibrate skill proficiency',
          },
          {
            to: '/roadmap',
            icon: Map,
            title: 'Learning Roadmap',
            sub: `${summary.overall_progress}% overall progress`,
          },
        ].map(({ to, icon: Icon, title, sub }) => (
          <Link
            key={to}
            to={to}
            className="pp-card-interactive p-4 flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-lg bg-subtle border border-line flex items-center justify-center text-accent-text shrink-0">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{title}</p>
                <p className="text-xs text-ink-faint truncate">{sub}</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-ink-faint group-hover:text-accent-text shrink-0 transition-colors" />
          </Link>
        ))}
      </section>

      {/* Two-Column Core Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Skill Development & Gaps (7 cols) */}
        <section className="lg:col-span-7 pp-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Skill Development &amp; Gaps</h2>
              <p className="text-xs text-ink-muted">
                Highest-priority competencies for {summary.target_career_name || 'your goal'}
              </p>
            </div>
            <Link to="/skill-gap" className="text-xs font-medium text-accent-text hover:underline inline-flex items-center gap-1">
              Full analysis <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {summary.top_gaps.length === 0 ? (
            <p className="text-xs text-ink-muted py-6">
              Select a target career in Settings or complete a diagnostic quiz to compute skill gaps.
            </p>
          ) : (
            <div className="space-y-4">
              {summary.top_gaps.map((g) => {
                const ratio = Math.min(
                  100,
                  Math.round((g.student_proficiency / Math.max(g.target_proficiency, 1)) * 100)
                );
                return (
                  <div key={g.skill_id} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-ink">{g.skill_name}</span>
                      <span className="font-mono text-ink-muted tabular-nums shrink-0">
                        {g.student_proficiency.toFixed(0)}% / {g.target_proficiency.toFixed(0)}%
                        <span className="text-ink-faint ml-1.5">(Gap {g.skill_gap.toFixed(0)}%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-300"
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {careerMatches.length > 0 && (
            <div className="pt-4 border-t border-line">
              <div className="flex items-center justify-between mb-2.5">
                <span className="pp-eyebrow flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-accent-text" />
                  Top Career Matches (Cosine Similarity)
                </span>
                <Link to="/careers" className="text-xs font-medium text-accent-text hover:underline">
                  Compare all
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {careerMatches.map((m) => (
                  <div key={m.career_id} className="rounded-lg bg-subtle/70 border border-line px-3 py-2">
                    <p className="text-xs font-medium text-ink truncate">{m.career_name}</p>
                    <p className="text-[11px] font-mono text-ink-muted mt-0.5 tabular-nums">
                      {m.readiness_score}% ready · cos {m.cosine_similarity.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Upcoming Milestones & Recent Activity (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <section className="pp-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Upcoming Milestones</h2>
              <Link to="/roadmap" className="text-xs font-medium text-accent-text hover:underline">
                View roadmap
              </Link>
            </div>
            {summary.upcoming_targets.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-status-success py-3">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>All current roadmap milestones completed.</span>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {summary.upcoming_targets.map((t) => (
                  <div key={t.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-ink-faint">
                        Week {t.week_number} · {t.estimated_hours}h
                      </p>
                      <p className="text-sm font-medium text-ink truncate">{t.title}</p>
                    </div>
                    <Badge tone={t.status === 'in_progress' ? 'accent' : 'neutral'}>
                      {t.status.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="pp-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Recent Quiz Activity</h2>
              <Link to="/quizzes" className="text-xs font-medium text-accent-text hover:underline">
                All attempts
              </Link>
            </div>
            {recentQuizzes.length === 0 ? (
              <p className="text-xs text-ink-muted py-2">
                No quiz attempts recorded yet. Take a diagnostic quiz to establish your baseline.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {recentQuizzes.map((q) => (
                  <div key={q.attempt_id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">{q.quiz_title}</p>
                      <p className="text-[11px] text-ink-faint">
                        {q.correct_count}/{q.total_questions} correct · {new Date(q.submitted_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-accent-text tabular-nums">
                      {q.score_percentage}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Recommended Next Actions */}
      <section className="pp-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">Recommended Next Actions</h2>
            <p className="text-xs text-ink-muted">
              Ordered by prerequisite readiness and career skill-gap impact
            </p>
          </div>
          <Link to="/recommendations" className="text-xs font-medium text-accent-text hover:underline inline-flex items-center gap-1">
            All recommendations <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {summary.top_recommendations.length === 0 ? (
          <p className="text-xs text-ink-muted py-2">
            No active recommendations. Refresh recommendations from the Recommendations page.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.top_recommendations.map((rec) => (
              <div key={rec.id} className="rounded-lg border border-line bg-subtle/40 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-accent-text">
                    #{rec.priority_rank} · {rec.category}
                  </span>
                  <span className="text-ink-faint tabular-nums">{rec.estimated_hours}h est.</span>
                </div>
                <h3 className="text-sm font-semibold text-ink">{rec.skill_name}</h3>
                <p className="text-xs text-ink-muted leading-relaxed">{rec.reason}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
