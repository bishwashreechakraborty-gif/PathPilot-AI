import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, GraduationCap, Clock } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import { useTheme } from '../context/ThemeContext';
import type { DashboardAnalytics } from '../types';

export function AnalyticsPage() {
  const { theme } = useTheme();
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardAnalytics>('/dashboard/analytics')
      .then(setAnalytics)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton rows={4} />;
  if (error || !analytics) {
    return (
      <div className="pp-card p-6 border-status-danger-border text-sm text-status-danger">
        {error || 'Unable to load analytics.'}
      </div>
    );
  }

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#414C42' : '#E5E2D8';
  const axisColor = isDark ? '#B7BCAF' : '#74776E';
  const primaryColor = isDark ? '#78917B' : '#244B3B';
  const secondaryColor = isDark ? '#B66E52' : '#B66E52';
  const targetBarColor = isDark ? '#525E53' : '#D8CBB5';
  const tooltipStyle = {
    backgroundColor: isDark ? '#29332B' : '#FFFFFF',
    borderColor: gridStroke,
    borderRadius: '8px',
    fontSize: '12px',
    color: isDark ? '#F3F1E9' : '#292D29',
  };

  const pieData = [
    { name: 'Completed', value: analytics.topic_status_counts.completed },
    { name: 'In Progress', value: analytics.topic_status_counts.in_progress },
    { name: 'Pending', value: analytics.topic_status_counts.pending },
  ];
  const pieColors = isDark
    ? ['#78917B', '#B99A5E', '#525E53']
    : ['#557C5C', '#B99A5E', '#D8CBB5'];

  const totalTopics =
    analytics.topic_status_counts.completed +
    analytics.topic_status_counts.in_progress +
    analytics.topic_status_counts.pending;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career & Readiness"
        title="Learning Analytics & Reports"
        description="Visualizing real quiz performance, study activity logs, skill proficiency, and roadmap completion from stored records."
        actions={
          <>
            <button
              onClick={() => api.downloadBlob('/reports/progress', 'pathpilot_progress_report.pdf')}
              className="pp-btn-secondary text-xs"
            >
              <Download className="h-3.5 w-3.5" /> Progress PDF
            </button>
            <button
              onClick={() => api.downloadBlob('/reports/skills', 'pathpilot_skills_report.pdf')}
              className="pp-btn-secondary text-xs"
            >
              <Download className="h-3.5 w-3.5" /> Skills PDF
            </button>
            <button
              onClick={() => api.downloadBlob('/reports/roadmap', 'pathpilot_roadmap_report.pdf')}
              className="pp-btn-primary text-xs"
            >
              <Download className="h-3.5 w-3.5" /> Roadmap PDF
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quiz Score Progression */}
        <section className="pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Quiz Score Progression</h2>
          {analytics.quiz_score_trend.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No quiz scores recorded"
              description="Complete diagnostic quizzes to plot your score trend over time."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.quiz_score_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisColor }} stroke={gridStroke} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisColor }} stroke={gridStroke} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={primaryColor}
                    strokeWidth={2.2}
                    dot={{ r: 4, fill: primaryColor }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Weekly Study Hours */}
        <section className="pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Weekly Logged Study Hours</h2>
          {analytics.weekly_activity.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No study hours logged yet"
              description="Upload PDFs, take quizzes, or complete roadmap topics to track weekly effort."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weekly_activity}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: axisColor }} stroke={gridStroke} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={gridStroke} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="hours" fill={secondaryColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Skill Proficiency Breakdown */}
        <section className="lg:col-span-7 pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Skill Proficiency Breakdown</h2>
          {analytics.skill_proficiency_breakdown.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No skill data available"
              description="Select a career goal or rate your skills in Settings to inspect proficiency."
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.skill_proficiency_breakdown.slice(0, 8).map((s) => ({
                    name: s.skill.length > 14 ? s.skill.slice(0, 13) + '…' : s.skill,
                    Proficiency: s.proficiency,
                    Target: s.target,
                  }))}
                  margin={{ top: 8, right: 12, left: 0, bottom: 32 }}
                >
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
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="Proficiency" fill={primaryColor} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Target" fill={targetBarColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Roadmap Completion Pie */}
        <section className="lg:col-span-5 pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Roadmap Topic Status</h2>
          {totalTopics === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No roadmap topics yet"
              description="Generate a learning roadmap to track topic completion."
            />
          ) : (
            <div className="h-72 flex flex-col items-center justify-center">
              <ResponsiveContainer width="100%" height="85%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-4 text-xs text-ink-muted">
                {pieData.map((entry, idx) => (
                  <span key={entry.name} className="inline-flex items-center gap-1.5 tabular-nums">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: pieColors[idx] }}
                    />
                    {entry.name}: {entry.value}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
