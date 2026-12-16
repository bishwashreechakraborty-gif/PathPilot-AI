import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import { useTheme } from '../context/ThemeContext';
import type { CareerReadinessIntelligence } from '../types';

export function ReadinessPage() {
  const { theme } = useTheme();
  const [data, setData] = useState<CareerReadinessIntelligence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<CareerReadinessIntelligence>('/readiness')
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load readiness intelligence'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton rows={4} />;
  if (error || !data) {
    return (
      <div className="pp-alert-error">{error || 'Unable to load career readiness metrics.'}</div>
    );
  }

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#414C42' : '#E5E2D8';
  const axisColor = isDark ? '#B7BCAF' : '#74776E';
  const barColor = isDark ? '#78917B' : '#244B3B';

  const bandTone =
    data.overall_readiness_score >= 75
      ? 'success'
      : data.overall_readiness_score >= 50
      ? 'warning'
      : 'neutral';

  const chartData = data.dimensions.map((d) => ({
    name: d.label.split(' ')[0],
    Score: d.score,
    Weight: Math.round(d.weight * 100),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career Readiness Intelligence"
        title={`Readiness Profile — ${data.career_name}`}
        description={data.formula_explanation}
        actions={
          <Badge tone={bandTone}>
            <ShieldCheck className="h-3.5 w-3.5" /> {data.readiness_band}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="pp-card p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Composite Readiness Score
            </p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-semibold text-ink tabular-nums">
                {data.overall_readiness_score.toFixed(1)}%
              </span>
              <span className="text-xs text-ink-muted">/ 100</span>
            </div>
            <p className="mt-2 text-xs text-ink-muted leading-relaxed">
              Target career: <strong className="text-ink">{data.career_name}</strong>. Roadmap completion is currently{' '}
              <strong className="text-ink">{data.roadmap_progress.toFixed(0)}%</strong>.
            </p>
          </div>
          <div className="mt-5 h-2 rounded-full bg-subtle overflow-hidden border border-line">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${Math.min(100, data.overall_readiness_score)}%` }}
            />
          </div>
        </div>

        <div className="pp-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-ink mb-4">Four-Dimension Breakdown</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} axisLine={{ stroke: gridStroke }} />
                <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={{ stroke: gridStroke }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#29332B' : '#FFFFFF',
                    borderColor: gridStroke,
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: isDark ? '#F3F1E9' : '#292D29',
                  }}
                />
                <Bar dataKey="Score" fill={barColor} radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.dimensions.map((dim) => (
          <div key={dim.key} className="pp-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-ink">{dim.label}</h3>
                <p className="text-xs text-ink-muted">
                  Weight {Math.round(dim.weight * 100)}% • Contribution {dim.weighted_contribution.toFixed(1)} pts
                </p>
              </div>
              <Badge tone={dim.evaluated ? 'accent' : 'warning'}>
                {dim.evaluated ? `${dim.score.toFixed(1)}%` : 'Not evaluated'}
              </Badge>
            </div>
            <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
              <div
                className="h-full bg-accent"
                style={{ width: `${Math.min(100, dim.score)}%` }}
              />
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">{dim.evidence}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="pp-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-status-warning" />
            <h2 className="text-sm font-semibold text-ink">Identified Weaknesses & Next Evidence</h2>
          </div>
          {data.weaknesses.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-status-success py-2">
              <CheckCircle2 className="h-4 w-4" />
              All four readiness dimensions are active and above baseline thresholds.
            </div>
          ) : (
            <ul className="space-y-2">
              {data.weaknesses.map((w, idx) => (
                <li
                  key={idx}
                  className="text-xs text-ink-muted bg-subtle border border-line rounded-lg px-3 py-2.5 leading-relaxed"
                >
                  {w}
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2 flex flex-wrap gap-2">
            <Link to="/resume" className="pp-btn-secondary text-xs">
              Analyze Resume <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/github" className="pp-btn-secondary text-xs">
              Evaluate GitHub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/interviews" className="pp-btn-primary text-xs">
              Practice Interview <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="pp-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-ink">Priority Skill Gaps</h2>
          {data.top_skill_gaps.length === 0 ? (
            <p className="text-xs text-ink-muted">No critical skill gaps detected for {data.career_name}.</p>
          ) : (
            <div className="space-y-2.5">
              {data.top_skill_gaps.slice(0, 5).map((gap) => (
                <div key={gap.skill_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{gap.skill_name}</span>
                    <span className="text-ink-muted tabular-nums">
                      {gap.student_proficiency}% / {gap.target_proficiency}% (gap {gap.skill_gap}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                    <div
                      className="h-full bg-botanical-terracotta"
                      style={{ width: `${Math.min(100, gap.student_proficiency)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
