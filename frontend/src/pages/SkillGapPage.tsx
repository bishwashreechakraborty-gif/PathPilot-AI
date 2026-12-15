import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { RecommendationItem, SkillGapAnalysis } from '../types';

export function SkillGapPage() {
  const [analysis, setAnalysis] = useState<SkillGapAnalysis | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setError(null);
    try {
      const [gapData, recData] = await Promise.all([
        api.get<SkillGapAnalysis>('/skills/gaps'),
        api.get<RecommendationItem[]>('/recommendations'),
      ]);
      setAnalysis(gapData);
      setRecommendations(recData);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load skill-gap analysis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleRefreshRecs = async () => {
    setRefreshing(true);
    try {
      const updated = await api.post<RecommendationItem[]>('/recommendations/refresh');
      setRecommendations(updated);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCompleteRec = async (id: string) => {
    await api.patch(`/recommendations/${id}/complete`);
    await loadAll();
  };

  if (loading) return <div className="glass-card p-8 animate-pulse">Running ML skill-gap analysis...</div>;
  if (error || !analysis) return <div className="glass-card p-6 text-rose-500">{error}</div>;

  const chartData = analysis.gaps.map((g) => ({
    name: g.skill_name.length > 16 ? g.skill_name.slice(0, 15) + '…' : g.skill_name,
    Current: g.student_proficiency,
    Target: g.target_proficiency,
    Gap: g.skill_gap,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">ML Skill-Gap Analyzer &amp; Recommendations</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Target Role: <strong>{analysis.career_name}</strong> • Readiness:{' '}
            <strong className="text-brand-purple dark:text-blue-400">{analysis.readiness_percentage}%</strong>
          </p>
        </div>
        <button
          onClick={() => api.downloadBlob('/reports/skills', 'pathpilot_skills_report.pdf')}
          className="btn-secondary text-xs"
        >
          <Download className="h-4 w-4" />
          Download Skill Gap PDF
        </button>
      </div>

      {/* Gap Bar Chart */}
      <div className="glass-card p-6">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
          <Target className="h-4 w-4 text-brand-purple" />
          Current Proficiency vs. Career Target
        </h2>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
              <XAxis dataKey="name" angle={-20} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend verticalAlign="top" height={36} />
              <Bar dataKey="Current" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Target" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weak Topics + Exploratory K-Means Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Priority Weak Topics
          </h2>
          <div className="space-y-2.5">
            {analysis.weak_topics.length === 0 ? (
              <p className="text-sm text-emerald-500">No major gaps detected above 10%!</p>
            ) : (
              analysis.weak_topics.map((w) => (
                <div
                  key={w.skill_id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium">{w.skill_name}</p>
                    <p className="text-xs text-slate-500">{w.category} • Weight {w.importance_weight}x</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    Gap: {w.skill_gap.toFixed(0)}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-blue" />
            Cosine Similarity Career Matches &amp; K-Means Status
          </h2>
          <div className="space-y-2">
            {analysis.career_matches.slice(0, 4).map((m) => (
              <div key={m.career_id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-100/70 dark:bg-navy-800/60">
                <span className="font-medium">{m.career_name}</span>
                <span className="font-mono text-brand-purple dark:text-blue-400">
                  cos={m.cosine_similarity.toFixed(3)} • readiness={m.readiness_score}%
                </span>
              </div>
            ))}
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <strong className="text-slate-700 dark:text-slate-200 block mb-1">
              Exploratory K-Means Segmentation ({analysis.exploratory_clustering.status})
            </strong>
            {analysis.exploratory_clustering.message}
          </div>
        </div>
      </div>

      {/* Explainable Content-Based Recommendations */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Explainable Content-Based Recommendations</h2>
          <button onClick={() => void handleRefreshRecs()} disabled={refreshing} className="btn-secondary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Ranking
          </button>
        </div>

        <div className="space-y-4">
          {recommendations.map((rec) => (
            <div key={rec.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-purple/15 text-brand-purple dark:text-purple-300">
                    Rank #{rec.priority_rank}
                  </span>
                  <h3 className="font-semibold text-sm">{rec.skill_name}</h3>
                  <span className="text-xs text-slate-500">({rec.estimated_hours}h)</span>
                </div>
                {rec.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                    <CheckCircle2 className="h-4 w-4" /> Completed
                  </span>
                ) : (
                  <button onClick={() => void handleCompleteRec(rec.id)} className="btn-secondary text-xs py-1.5">
                    Mark Completed
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{rec.reason}</p>
              {rec.resources.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {rec.resources.map((res, idx) => (
                    <a
                      key={idx}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-brand-blue/10 text-brand-blue hover:underline"
                    >
                      {res.title} ({res.resource_type})
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
