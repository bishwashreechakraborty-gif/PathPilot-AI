import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, ExternalLink, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import type { StudyPlanItem } from '../types';

const DAY_NAMES = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function PlannerPage() {
  const [items, setItems] = useState<StudyPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<StudyPlanItem[]>('/planner')
      .then(setItems)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load weekly planner'))
      .finally(() => setLoading(false));
  }, []);

  const handleRegenerate = async () => {
    setError(null);
    setRegenerating(true);
    try {
      const refreshed = await api.post<StudyPlanItem[]>('/planner/generate');
      setItems(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to regenerate study schedule');
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggle = async (item: StudyPlanItem) => {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    try {
      const updated = await api.patch<StudyPlanItem>(`/planner/items/${item.id}`, {
        status: nextStatus,
      });
      setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to update planner task');
    }
  };

  if (loading) return <PageSkeleton rows={4} />;

  const completedCount = items.filter((i) => i.status === 'completed').length;
  const totalMinutes = items.reduce((acc, i) => acc + i.estimated_minutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Adaptive Learning Planner"
        title="Weekly Personalized Study Schedule"
        description="Dynamically balances skill-gap study blocks, weak-topic revision from quiz performance, and diagnostic practice within your weekly hours."
        actions={
          <button onClick={handleRegenerate} disabled={regenerating} className="pp-btn-primary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Adapting Plan...' : 'Regenerate Adaptive Plan'}
          </button>
        }
      />

      {error && <div className="pp-alert-error">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Tasks Completed This Week</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">
            {completedCount} / {items.length}
          </p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Planned Weekly Volume</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">
            {(totalMinutes / 60).toFixed(1)} hrs
          </p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Week Starting</p>
          <p className="text-lg font-semibold text-ink mt-1">{items[0]?.week_start_date || 'Current Week'}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No weekly tasks generated yet"
          description="Generate an adaptive weekly study plan based on your skill gaps and recent quiz outcomes."
          action={
            <button onClick={handleRegenerate} className="pp-btn-primary text-xs">
              Generate Weekly Plan
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const done = item.status === 'completed';
            return (
              <div
                key={item.id}
                className={`pp-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  done ? 'opacity-80' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={`Toggle ${item.title}`}
                    onClick={() => void handleToggle(item)}
                    className="mt-0.5 text-accent-text hover:opacity-80 shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-status-success" />
                    ) : (
                      <Circle className="h-5 w-5 text-ink-faint" />
                    )}
                  </button>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{DAY_NAMES[item.day_of_week] || `Day ${item.day_of_week}`}</Badge>
                      <Badge
                        tone={
                          item.task_type === 'revision'
                            ? 'warning'
                            : item.task_type === 'quiz_practice'
                            ? 'accent'
                            : 'neutral'
                        }
                      >
                        {item.task_type.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs text-ink-faint">{item.estimated_minutes} min</span>
                    </div>
                    <h3 className={`text-sm font-semibold ${done ? 'line-through text-ink-muted' : 'text-ink'}`}>
                      {item.title}
                    </h3>
                    <p className="text-xs text-ink-muted leading-relaxed">{item.reason}</p>
                  </div>
                </div>
                {item.resource_url && (
                  <a
                    href={item.resource_url}
                    target="_blank"
                    rel="noreferrer"
                    className="pp-btn-secondary text-xs shrink-0"
                  >
                    {item.resource_title || 'Open Resource'} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
