import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, Download, ExternalLink, Map, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../api/client';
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

  if (loading) return <div className="glass-card p-8 animate-pulse">Loading your learning roadmap...</div>;
  if (!roadmap) return <div className="glass-card p-6 text-rose-500">{error || 'Roadmap unavailable'}</div>;

  const groupedByWeek = roadmap.topics.reduce<Record<number, RoadmapTopic[]>>((acc, topic) => {
    acc[topic.week_number] = acc[topic.week_number] || [];
    acc[topic.week_number].push(topic);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Map className="h-6 w-6 text-brand-purple" />
            {roadmap.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {roadmap.target_weeks}-week prerequisite-ordered plan • Progress:{' '}
            <strong className="text-brand-purple dark:text-blue-400">{roadmap.progress_percentage}%</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 glass-card px-3 py-1.5">
            <span className="text-xs text-slate-500">Hrs/Wk:</span>
            <input
              type="number"
              min={2}
              max={60}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-14 bg-transparent text-xs font-semibold focus:outline-none"
            />
          </div>
          <button onClick={() => void handleRegenerate()} disabled={regenerating} className="btn-secondary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            Rebuild Plan
          </button>
          <button
            onClick={() => api.downloadBlob('/reports/roadmap', 'pathpilot_roadmap_report.pdf')}
            className="btn-primary text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            PDF Roadmap
          </button>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="glass-card p-4">
        <div className="h-3 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-purple via-brand-blue to-brand-cyan transition-all duration-300"
            style={{ width: `${roadmap.progress_percentage}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      {/* Weekly Timeline */}
      <div className="space-y-6">
        {Object.entries(groupedByWeek).map(([week, topics]) => (
          <div key={week} className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="font-bold text-base">Week {week} Targets</h2>
              <span className="text-xs text-slate-500">
                {topics.reduce((sum, t) => sum + t.estimated_hours, 0).toFixed(1)}h total
              </span>
            </div>

            <div className="space-y-3">
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      {topic.status === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : topic.status === 'in_progress' ? (
                        <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <h3 className="font-semibold text-sm">{topic.title}</h3>
                      <span className="text-xs text-slate-500">({topic.estimated_hours}h)</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{topic.description}</p>
                    {topic.prerequisites.length > 0 && (
                      <p className="text-[11px] text-slate-500">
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
                            className="inline-flex items-center gap-1 text-[11px] text-brand-blue hover:underline"
                          >
                            {r.title} <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <select
                    value={topic.status}
                    onChange={(e) => void handleStatusChange(topic.id, e.target.value as RoadmapTopic['status'])}
                    className="input-field sm:w-36 text-xs shrink-0"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
