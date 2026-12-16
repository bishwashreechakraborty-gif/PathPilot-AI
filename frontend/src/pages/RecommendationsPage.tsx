import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Lightbulb, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import type { RecommendationItem } from '../types';

export function RecommendationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const data = await api.get<RecommendationItem[]>('/recommendations');
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const updated = await api.post<RecommendationItem[]>('/recommendations/refresh');
      setItems(updated);
      showToast('Recommendations recalculated from your latest proficiency profile.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Refresh failed', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleComplete = async (rec: RecommendationItem) => {
    try {
      await api.patch(`/recommendations/${rec.id}/complete`);
      showToast(`Completed "${rec.skill_name}" and synchronized your roadmap.`, 'success');
      await load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Failed to complete topic', 'error');
    }
  };

  const visible = items.filter((i) => (filter === 'all' ? true : i.status === filter));

  if (loading) return <PageSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career & Readiness"
        title="Personalized Recommendations"
        description="Explainable, prerequisite-ordered topics matched to your career goal, skill gaps, study hours, and preferred learning style."
        actions={
          <>
            <select
              aria-label="Filter recommendations by status"
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="pp-input w-36 text-xs py-1.5"
            >
              <option value="all">All ({items.length})</option>
              <option value="active">Active ({items.filter((i) => i.status === 'active').length})</option>
              <option value="completed">Completed ({items.filter((i) => i.status === 'completed').length})</option>
            </select>
            <button onClick={() => void handleRefresh()} disabled={refreshing} className="pp-btn-primary text-xs">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </>
        }
      />

      {error && (
        <div role="alert" className="pp-alert-error p-4">
          {error}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No recommendations match this filter"
          description="Try switching the filter or refreshing recommendations to generate an updated prioritized plan."
          action={
            <button onClick={() => void handleRefresh()} className="pp-btn-secondary text-xs">
              Refresh Recommendations
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((rec) => (
            <article key={rec.id} className="pp-card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge tone="accent">Priority #{rec.priority_rank}</Badge>
                  <h2 className="text-base font-semibold text-ink">{rec.skill_name}</h2>
                  <Badge tone="neutral">{rec.category}</Badge>
                  <span className="font-mono text-xs text-ink-faint tabular-nums">
                    Gap {rec.skill_gap.toFixed(0)}% · {rec.estimated_hours}h est.
                  </span>
                </div>

                {rec.status === 'completed' ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </Badge>
                ) : (
                  <button
                    onClick={() => void handleComplete(rec)}
                    className="pp-btn-secondary text-xs py-1.5 px-3"
                  >
                    Mark Completed
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{rec.reason}</p>

              {rec.prerequisites.length > 0 && (
                <p className="text-[11px] text-ink-faint">
                  Prerequisites: {rec.prerequisites.join(', ')}
                </p>
              )}

              {rec.resources.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {rec.resources.map((res, idx) => (
                    <a
                      key={idx}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-subtle border border-line text-accent-text hover:border-accent/40 transition-colors"
                    >
                      <span>{res.title}</span>
                      <span className="text-ink-faint">({res.resource_type})</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
