import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { CareerProfile } from '../types';

export function CareersPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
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

  const handleSelectCareer = async (career: CareerProfile) => {
    setUpdatingId(career.id);
    try {
      await api.put('/profile', { target_career_id: career.id });
      await api.post('/roadmap', { target_career_id: career.id });
      await api.post('/recommendations/refresh');
      await refreshUser();
      showToast(`Switched target role to ${career.name} and rebuilt roadmap.`, 'success');
      navigate('/roadmap');
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Failed to switch career target';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <PageSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career & Readiness"
        title="Career Explorer"
        description="Compare target competencies across 7 Computer Science engineering tracks and switch your active roadmap anytime."
      />

      {error && (
        <div role="alert" className="pp-alert-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {careers.map((career) => {
          const isCurrent = user?.profile?.target_career_id === career.id;
          return (
            <section
              key={career.id}
              className={`pp-card p-6 flex flex-col justify-between gap-5 ${
                isCurrent ? 'border-accent ring-1 ring-accent' : ''
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Compass className="h-4 w-4 text-accent-text shrink-0" />
                      <h2 className="text-base font-semibold text-ink">{career.name}</h2>
                    </div>
                    {career.avg_salary_band && (
                      <p className="text-xs text-ink-faint mt-0.5">
                        Indicative Band: {career.avg_salary_band}
                      </p>
                    )}
                  </div>
                  <Badge tone={isCurrent ? 'accent' : 'neutral'}>
                    {career.match_score?.toFixed(1) ?? '0.0'}% Ready
                  </Badge>
                </div>

                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {career.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {career.key_focus_areas.map((area) => (
                    <span
                      key={area}
                      className="text-[11px] px-2.5 py-0.5 rounded-md bg-subtle border border-line text-ink-muted"
                    >
                      {area}
                    </span>
                  ))}
                </div>

                {career.required_skills && (
                  <div className="pt-2 border-t border-line">
                    <p className="pp-eyebrow mb-2">Core Skill Benchmarks</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {career.required_skills.slice(0, 6).map((rs) => (
                        <div
                          key={rs.skill_id}
                          className="flex justify-between px-2.5 py-1.5 rounded-md bg-subtle/60 border border-line"
                        >
                          <span className="truncate pr-2 text-ink">{rs.skill_name}</span>
                          <span className="font-mono font-semibold text-accent-text tabular-nums">
                            {rs.target_proficiency}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end border-t border-line">
                {isCurrent ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Active Career Goal
                  </Badge>
                ) : (
                  <button
                    onClick={() => void handleSelectCareer(career)}
                    disabled={updatingId === career.id}
                    className="pp-btn-primary text-xs"
                  >
                    {updatingId === career.id ? 'Updating Roadmap...' : 'Set as Target & Build Roadmap'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
