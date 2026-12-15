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
import { BarChart3, Download } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { DashboardAnalytics } from '../types';

const PIE_COLORS = ['#10b981', '#f59e0b', '#64748b'];

export function AnalyticsPage() {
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

  if (loading) return <div className="glass-card p-8 animate-pulse">Loading analytics...</div>;
  if (error || !analytics) return <div className="glass-card p-6 text-rose-500">{error}</div>;

  const pieData = [
    { name: 'Completed', value: analytics.topic_status_counts.completed },
    { name: 'In Progress', value: analytics.topic_status_counts.in_progress },
    { name: 'Pending', value: analytics.topic_status_counts.pending },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-brand-purple" />
            Learning Analytics &amp; Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Visualizing real quiz performance, study activity logs, and roadmap mastery.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => api.downloadBlob('/reports/progress', 'pathpilot_progress_report.pdf')}
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Progress PDF
          </button>
          <button
            onClick={() => api.downloadBlob('/reports/skills', 'pathpilot_skills_report.pdf')}
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Skills PDF
          </button>
          <button
            onClick={() => api.downloadBlob('/reports/roadmap', 'pathpilot_roadmap_report.pdf')}
            className="btn-primary text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Roadmap PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quiz Score Trend */}
        <div className="glass-card p-6">
          <h2 className="text-base font-semibold mb-4">Quiz Score Progression</h2>
          {analytics.quiz_score_trend.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Complete quizzes to see your score progression chart.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.quiz_score_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Weekly Study Activity */}
        <div className="glass-card p-6">
          <h2 className="text-base font-semibold mb-4">Weekly Logged Study Hours</h2>
          {analytics.weekly_activity.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Upload documents, take quizzes, or complete topics to log study hours.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weekly_activity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="hours" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Topic Status Breakdown */}
      <div className="glass-card p-6">
        <h2 className="text-base font-semibold mb-4">Roadmap Topic Completion Breakdown</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                {pieData.map((entry, idx) => (
                  <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
