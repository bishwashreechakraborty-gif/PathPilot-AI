import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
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

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-32 glass-card bg-slate-200/50 dark:bg-navy-800/50" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Lightbulb className="h-6 w-6 text-brand-purple" />
            Personalized Learning Recommendations
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Explainable, prerequisite-ordered topics matched to your career goal, skill gaps, and study style.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter recommendations by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="input-field w-36 text-xs"
          >
            <option value="all">All ({items.length})</option>
            <option value="active">Active ({items.filter((i) => i.status === 'active').length})</option>
            <option value="completed">Completed ({items.filter((i) => i.status === 'completed').length})</option>
          </select>
          <button onClick={() => void handleRefresh()} disabled={refreshing} className="btn-primary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-xs text-rose-500">
          {error}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No recommendations match this filter. Try refreshing recommendations or completing a diagnostic quiz.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((rec) => (
            <div key={rec.id} className="glass-card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-brand-purple/15 text-brand-purple dark:text-purple-300">
                    Priority #{rec.priority_rank}
                  </span>
                  <h2 className="text-base font-bold">{rec.skill_name}</h2>
                  <span className="text-xs px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                    {rec.category}
                  </span>
                  <span className="text-xs text-slate-500">
                    Gap: {rec.skill_gap.toFixed(0)}% • {rec.estimated_hours}h est.
                  </span>
                </div>

                {rec.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                    <CheckCircle2 className="h-4 w-4" /> Completed
                  </span>
                ) : (
                  <button onClick={() => void handleComplete(rec)} className="btn-secondary text-xs">
                    <Sparkles className="h-3.5 w-3.5 text-brand-purple" />
                    Mark Completed
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {rec.reason}
              </p>

              {rec.prerequisites.length > 0 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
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
                      className="inline-flex items-center gap-1 text-[11px] px-3 py-1 rounded-lg bg-brand-blue/10 text-brand-blue hover:underline"
                    >
                      {res.title} ({res.resource_type}, {res.difficulty})
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
