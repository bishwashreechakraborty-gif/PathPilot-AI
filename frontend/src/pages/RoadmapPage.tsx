import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, Download, ExternalLink, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import type { LearningRoadmap, RoadmapTopic } from '../types';

export function RoadmapPage() {
  const { showToast } = useToast();
  const [roadmap, setRoadmap] = useState<LearningRoadmap | null>(null);
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<LearningRoadmap>('/roadmap')
      .then((rm) => {
        setRoadmap(rm);
        setWeeklyHours(rm.weekly_hours);
      })
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load roadmap'))
      .finally(() => setLoading(false));
  }, []);

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError(null);
    try {
      const rm = await api.post<LearningRoadmap>('/roadmap', { weekly_hours: weeklyHours });
      setRoadmap(rm);
      showToast(`Roadmap rebuilt for ${weeklyHours} hrs/week.`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Failed to update roadmap';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const handleStatusChange = async (topicId: string, status: RoadmapTopic['status']) => {
    try {
      const updated = await api.patch<LearningRoadmap>(`/roadmap/topics/${topicId}`, { status });
      setRoadmap(updated);
      showToast(`Topic marked ${status.replace('_', ' ')} (${updated.progress_percentage}% complete).`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Failed to update topic status';
      setError(msg);
      showToast(msg, 'error');
    }
  };

  if (loading) return <PageSkeleton rows={4} />;
  if (!roadmap) {
    return (
      <div className="pp-card p-6 border-status-danger-border text-sm text-status-danger">
        {error || 'Roadmap unavailable'}
      </div>
    );
  }

  const groupedByWeek = roadmap.topics.reduce<Record<number, RoadmapTopic[]>>((acc, topic) => {
    acc[topic.week_number] = acc[topic.week_number] || [];
    acc[topic.week_number].push(topic);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career & Readiness"
        title={roadmap.title}
        description={`${roadmap.target_weeks}-week prerequisite-ordered study plan · ${roadmap.progress_percentage}% complete`}
        actions={
          <>
            <label className="inline-flex items-center gap-2 pp-card px-3 py-1.5 text-xs">
              <span className="text-ink-muted">Hrs/Wk:</span>
              <input
                type="number"
                aria-label="Weekly study hours"
                min={2}
                max={60}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-12 bg-transparent font-mono font-semibold text-ink focus:outline-none tabular-nums"
              />
            </label>
            <button onClick={() => void handleRegenerate()} disabled={regenerating} className="pp-btn-secondary text-xs">
              <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
              Rebuild Plan
            </button>
            <button
              onClick={() => api.downloadBlob('/reports/roadmap', 'pathpilot_roadmap_report.pdf')}
              className="pp-btn-primary text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              PDF Roadmap
            </button>
          </>
        }
      />

      {/* Overall Completion Bar */}
      <section className="pp-card p-5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-ink">Overall Roadmap Completion</span>
          <span className="font-mono font-semibold text-accent-text tabular-nums">
            {roadmap.progress_percentage}%
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-subtle overflow-hidden">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${roadmap.progress_percentage}%` }}
          />
        </div>
      </section>

      {error && (
        <div role="alert" className="pp-alert-error">
          {error}
        </div>
      )}

      {/* Weekly Milestone Sections */}
      <div className="space-y-5">
        {Object.entries(groupedByWeek).map(([week, topics]) => (
          <section key={week} className="pp-card overflow-hidden">
            <div className="px-6 py-3.5 border-b border-line bg-subtle/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h2 className="font-semibold text-sm text-ink">Week {week} Milestones</h2>
                <Badge tone="neutral">
                  {topics.filter((t) => t.status === 'completed').length}/{topics.length} done
                </Badge>
              </div>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {topics.reduce((sum, t) => sum + t.estimated_hours, 0).toFixed(1)}h total
              </span>
            </div>

            <div className="divide-y divide-line">
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {topic.status === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4 text-status-success shrink-0" />
                      ) : topic.status === 'in_progress' ? (
                        <Clock className="h-4 w-4 text-status-warning shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-ink-faint shrink-0" />
                      )}
                      <h3 className="font-semibold text-sm text-ink">{topic.title}</h3>
                      <span className="font-mono text-xs text-ink-faint tabular-nums">
                        ({topic.estimated_hours}h)
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">{topic.description}</p>
                    {topic.prerequisites.length > 0 && (
                      <p className="text-[11px] text-ink-faint">
                        Prerequisites: {topic.prerequisites.join(', ')}
                      </p>
                    )}
                    {topic.resources.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {topic.resources.map((r, i) => (
                          <a
                            key={i}
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded bg-subtle border border-line text-accent-text hover:border-accent/40 transition-colors"
                          >
                            {r.title} <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <select
                    aria-label={`Status for ${topic.title}`}
                    value={topic.status}
                    onChange={(e) =>
                      void handleStatusChange(topic.id, e.target.value as RoadmapTopic['status'])
                    }
                    className="pp-input sm:w-36 text-xs shrink-0 py-1.5"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
