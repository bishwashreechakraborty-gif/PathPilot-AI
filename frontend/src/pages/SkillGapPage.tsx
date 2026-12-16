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
import { AlertTriangle, CheckCircle2, Download, RefreshCw, Sparkles, Target } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import type { RecommendationItem, SkillGapAnalysis } from '../types';

export function SkillGapPage() {
  const { theme } = useTheme();
  const { showToast } = useToast();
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
      showToast('Skill gap ranking refreshed.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Refresh failed', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCompleteRec = async (rec: RecommendationItem) => {
    try {
      await api.patch(`/recommendations/${rec.id}/complete`);
      showToast(`Completed "${rec.skill_name}" and updated roadmap.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Failed to complete topic', 'error');
    }
  };

  if (loading) return <PageSkeleton rows={3} />;
  if (error || !analysis) {
    return (
      <div className="pp-card p-6 border-status-danger-border text-sm text-status-danger">
        {error || 'Unable to load skill gap analysis.'}
      </div>
    );
  }

  const chartData = analysis.gaps.map((g) => ({
    name: g.skill_name.length > 16 ? g.skill_name.slice(0, 15) + '…' : g.skill_name,
    Current: g.student_proficiency,
    Target: g.target_proficiency,
  }));

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#414C42' : '#E5E2D8';
  const axisColor = isDark ? '#B7BCAF' : '#74776E';
  const currentBar = isDark ? '#78917B' : '#244B3B';
  const targetBar = isDark ? '#525E53' : '#D8CBB5';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career & Readiness"
        title="ML Skill-Gap Analysis"
        description={`Comparing your calibrated proficiency against ${analysis.career_name} targets (Readiness: ${analysis.readiness_percentage}%).`}
        actions={
          <button
            onClick={() => api.downloadBlob('/reports/skills', 'pathpilot_skills_report.pdf')}
            className="pp-btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Download Skill Gap PDF
          </button>
        }
      />

      {/* Proficiency vs Target Chart */}
      <section className="pp-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Target className="h-4 w-4 text-accent-text" />
            Current Proficiency vs. Career Target
          </h2>
          <Badge tone="accent">{analysis.readiness_percentage}% Overall Readiness</Badge>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 44 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="name"
                angle={-20}
                textAnchor="end"
                interval={0}
                tick={{ fontSize: 11, fill: axisColor }}
                stroke={gridStroke}
              />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisColor }} stroke={gridStroke} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#29332B' : '#FFFFFF',
                  borderColor: gridStroke,
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: isDark ? '#F3F1E9' : '#292D29',
                }}
              />
              <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Current" fill={currentBar} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Target" fill={targetBar} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Weak Topics + Cosine Similarity Career Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-status-warning" />
            Priority Weak Topics
          </h2>
          {analysis.weak_topics.length === 0 ? (
            <p className="text-xs text-status-success py-2">
              No major skill gaps above 10% detected for this role.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {analysis.weak_topics.map((w) => (
                <div key={w.skill_id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{w.skill_name}</p>
                    <p className="text-xs text-ink-faint">
                      {w.category} · Importance {w.importance_weight}x
                    </p>
                  </div>
                  <Badge tone="warning">Gap {w.skill_gap.toFixed(0)}%</Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent-text" />
            Cosine Similarity Career Matches &amp; Cohort Status
          </h2>
          <div className="divide-y divide-line">
            {analysis.career_matches.slice(0, 5).map((m) => (
              <div key={m.career_id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-ink">{m.career_name}</span>
                <span className="font-mono text-ink-muted tabular-nums">
                  cos {m.cosine_similarity.toFixed(3)} · {m.readiness_score}% ready
                </span>
              </div>
            ))}
          </div>
          <div className="p-3.5 rounded-lg border border-line bg-subtle/50 text-xs text-ink-muted">
            <strong className="text-ink block mb-1">
              Exploratory K-Means Segmentation ({analysis.exploratory_clustering.status})
            </strong>
            {analysis.exploratory_clustering.message}
          </div>
        </section>
      </div>

      {/* Explainable Recommendations */}
      <section className="pp-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">Explainable Topic Recommendations</h2>
            <p className="text-xs text-ink-muted">Ordered by unmet prerequisites and weighted skill gap</p>
          </div>
          <button onClick={() => void handleRefreshRecs()} disabled={refreshing} className="pp-btn-secondary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Ranking
          </button>
        </div>

        <div className="divide-y divide-line">
          {recommendations.map((rec) => (
            <div key={rec.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">Rank #{rec.priority_rank}</Badge>
                  <h3 className="font-semibold text-sm text-ink">{rec.skill_name}</h3>
                  <span className="font-mono text-xs text-ink-faint tabular-nums">
                    ({rec.estimated_hours}h)
                  </span>
                </div>
                {rec.status === 'completed' ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </Badge>
                ) : (
                  <button
                    onClick={() => void handleCompleteRec(rec)}
                    className="pp-btn-secondary text-xs py-1.5 px-3"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">{rec.reason}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
