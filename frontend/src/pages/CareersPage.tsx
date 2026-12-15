import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { CareerProfile } from '../types';

export function CareersPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [careers, setCareers] = useState<CareerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<CareerProfile[]>('/careers')
      .then(setCareers)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load careers'))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectCareer = async (careerId: string) => {
    setUpdatingId(careerId);
    try {
      await api.put('/profile', { target_career_id: careerId });
      await api.post('/roadmap', { target_career_id: careerId });
      await api.post('/recommendations/refresh');
      await refreshUser();
      navigate('/roadmap');
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to switch career target');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <div className="glass-card p-8 animate-pulse">Loading career profiles...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Career Exploration &amp; Readiness Matching</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Compare required competencies across 7 CSE career tracks and switch your active roadmap goal anytime.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {careers.map((career) => {
          const isCurrent = user?.profile?.target_career_id === career.id;
          return (
            <div
              key={career.id}
              className={`glass-card p-6 flex flex-col justify-between gap-4 ${
                isCurrent ? 'ring-2 ring-brand-purple' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Compass className="h-5 w-5 text-brand-purple" />
                      <h2 className="text-lg font-bold">{career.name}</h2>
                    </div>
                    {career.avg_salary_band && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Indicative Band: {career.avg_salary_band}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-blue/15 text-brand-blue shrink-0">
                    {career.match_score?.toFixed(1) ?? '0.0'}% Ready
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300">{career.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {career.key_focus_areas.map((area) => (
                    <span
                      key={area}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300"
                    >
                      {area}
                    </span>
                  ))}
                </div>

                {career.required_skills && (
                  <div className="pt-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Top Required Skills
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {career.required_skills.slice(0, 6).map((rs) => (
                        <div key={rs.skill_id} className="flex justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-navy-800/60">
                          <span className="truncate pr-2">{rs.skill_name}</span>
                          <span className="font-semibold text-brand-purple dark:text-blue-400">
                            {rs.target_proficiency}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end">
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                    <CheckCircle2 className="h-4 w-4" /> Active Career Goal
                  </span>
                ) : (
                  <button
                    onClick={() => void handleSelectCareer(career.id)}
                    disabled={updatingId === career.id}
                    className="btn-primary text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {updatingId === career.id ? 'Updating Roadmap...' : 'Set as Target & Build Roadmap'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
