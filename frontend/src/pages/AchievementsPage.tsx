import { useEffect, useState } from 'react';
import { Award, Flame, Sparkles, Trophy } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import type { AchievementsResponse } from '../types';

export function AchievementsPage() {
  const [data, setData] = useState<AchievementsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AchievementsResponse>('/achievements')
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load achievements'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton rows={4} />;
  if (error || !data) {
    return <div className="pp-alert-error">{error || 'Unable to load achievements.'}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gamification & Milestones"
        title="Learning Streaks & Achievement Badges"
        description="Calculated exclusively from verified database timestamps across study activity logs, quiz attempts, resume audits, GitHub scans, and mock interviews."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="pp-card p-5">
          <div className="flex items-center gap-2 text-ink-muted text-xs">
            <Flame className="h-4 w-4 text-botanical-terracotta" /> Current Streak
          </div>
          <p className="text-3xl font-semibold text-ink mt-2 tabular-nums">
            {data.current_streak_days}d
          </p>
        </div>
        <div className="pp-card p-5">
          <div className="flex items-center gap-2 text-ink-muted text-xs">
            <Trophy className="h-4 w-4 text-botanical-gold" /> Longest Streak
          </div>
          <p className="text-3xl font-semibold text-ink mt-2 tabular-nums">
            {data.longest_streak_days}d
          </p>
        </div>
        <div className="pp-card p-5">
          <div className="flex items-center gap-2 text-ink-muted text-xs">
            <Sparkles className="h-4 w-4 text-accent-text" /> Deterministic XP
          </div>
          <p className="text-3xl font-semibold text-ink mt-2 tabular-nums">{data.xp_points}</p>
        </div>
        <div className="pp-card p-5">
          <div className="flex items-center gap-2 text-ink-muted text-xs">
            <Award className="h-4 w-4 text-status-success" /> Badges Earned
          </div>
          <p className="text-3xl font-semibold text-ink mt-2 tabular-nums">
            {data.earned_count} / {data.total_badges}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.badges.map((badge) => (
          <div
            key={badge.slug}
            className={`pp-card p-5 flex items-start justify-between gap-4 ${
              badge.earned ? '' : 'opacity-70'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-ink">{badge.title}</h2>
                <Badge tone="neutral">{badge.category}</Badge>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">{badge.description}</p>
              {badge.earned_at && (
                <p className="text-[11px] text-ink-faint">
                  Unlocked {new Date(badge.earned_at).toLocaleDateString()}
                </p>
              )}
            </div>
            <Badge tone={badge.earned ? 'success' : 'neutral'}>
              {badge.earned ? 'Earned' : 'Locked'}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
