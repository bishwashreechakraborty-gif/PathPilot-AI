import { FormEvent, useEffect, useState } from 'react';
import { Briefcase, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import type { MatchedJobItem } from '../types';

const STATUS_OPTIONS = ['saved', 'applied', 'interviewing', 'offer', 'rejected'] as const;

export function JobMatcherPage() {
  const [jobs, setJobs] = useState<MatchedJobItem[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('Remote / Hybrid');
  const [jobType, setJobType] = useState<'internship' | 'full_time' | 'part_time'>('internship');
  const [applyUrl, setApplyUrl] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<MatchedJobItem[]>('/jobs')
      .then(setJobs)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load job matches'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await api.post<MatchedJobItem>('/jobs', {
        title,
        company,
        location,
        job_type: jobType,
        apply_url: applyUrl.trim() || null,
        description,
      });
      setJobs((prev) => [created, ...prev].sort((a, b) => b.match_score - a.match_score));
      setTitle('');
      setCompany('');
      setApplyUrl('');
      setDescription('');
      setShowAdd(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not save job posting');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackStatus = async (jobId: string, statusVal: string) => {
    try {
      const updated = await api.post<{ status: string }>(
        `/jobs/${jobId}/apply`,
        { status: statusVal }
      );
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, application_status: updated.status }
            : j
        )
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to update application status');
    }
  };

  const handleDelete = async (jobId: string) => {
    try {
      await api.delete(`/jobs/${jobId}`);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not remove job posting');
    }
  };

  if (loading) return <PageSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Smart Job & Internship Matcher"
        title="Role Alignment & Application Tracker"
        description="Scores your real skill profile against role benchmarks and real job postings you add, explaining missing skills and tracking applications."
        actions={
          <button onClick={() => setShowAdd((v) => !v)} className="pp-btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" /> {showAdd ? 'Close Form' : 'Add Job Posting'}
          </button>
        }
      />

      {error && <div className="pp-alert-error">{error}</div>}

      {showAdd && (
        <form onSubmit={handleCreate} className="pp-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink">Save a Real Job or Internship Posting</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label htmlFor="job-title" className="block text-xs font-medium text-ink mb-1">
                Role Title
              </label>
              <input
                id="job-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. ML Engineer Intern"
                className="pp-input text-xs"
                required
              />
            </div>
            <div>
              <label htmlFor="job-company" className="block text-xs font-medium text-ink mb-1">
                Company
              </label>
              <input
                id="job-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
                className="pp-input text-xs"
                required
              />
            </div>
            <div>
              <label htmlFor="job-type" className="block text-xs font-medium text-ink mb-1">
                Type
              </label>
              <select
                id="job-type"
                value={jobType}
                onChange={(e) => setJobType(e.target.value as 'internship' | 'full_time' | 'part_time')}
                className="pp-input text-xs"
              >
                <option value="internship">Internship</option>
                <option value="full_time">Full-Time</option>
                <option value="part_time">Part-Time</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="job-location" className="block text-xs font-medium text-ink mb-1">
                Location
              </label>
              <input
                id="job-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="pp-input text-xs"
              />
            </div>
            <div>
              <label htmlFor="job-url" className="block text-xs font-medium text-ink mb-1">
                Posting URL (optional)
              </label>
              <input
                id="job-url"
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://..."
                className="pp-input text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="job-desc" className="block text-xs font-medium text-ink mb-1">
              Job Description & Requirements
            </label>
            <textarea
              id="job-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste skills and requirements (e.g. Python, SQL, FastAPI, Docker, PyTorch)..."
              className="pp-input text-xs"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="pp-btn-primary text-xs">
            {submitting ? 'Matching Skills...' : 'Save & Match Posting'}
          </button>
        </form>
      )}

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs available"
          description="Add a real job or internship description to compute skill match scores and track applications."
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div key={job.id} className="pp-card p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink">{job.title}</h2>
                    {job.is_reference_template ? (
                      <Badge tone="neutral">Benchmark Template</Badge>
                    ) : (
                      <Badge tone="accent">My Saved Posting</Badge>
                    )}
                    <Badge tone="neutral">{job.job_type.replace('_', ' ')}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {job.company} • {job.location}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-ink-faint">Match</p>
                    <p className="text-xl font-semibold text-ink tabular-nums">
                      {job.match_score.toFixed(1)}%
                    </p>
                  </div>
                  <Badge tone={job.match_score >= 70 ? 'success' : job.match_score >= 45 ? 'warning' : 'danger'}>
                    {job.match_score >= 70 ? 'Strong Fit' : job.match_score >= 45 ? 'Partial Fit' : 'Skill Gap'}
                  </Badge>
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">{job.explanation}</p>

              <div className="flex flex-wrap gap-1.5">
                {job.matched_skills.map((s) => (
                  <Badge key={`m-${s}`} tone="success">
                    Matched: {s}
                  </Badge>
                ))}
                {job.missing_skills.map((s) => (
                  <Badge key={`g-${s}`} tone="warning">
                    Missing: {s}
                  </Badge>
                ))}
              </div>

              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor={`status-${job.id}`} className="text-xs text-ink-muted">
                    Application Status:
                  </label>
                  <select
                    id={`status-${job.id}`}
                    value={job.application_status || ''}
                    onChange={(e) => {
                      if (e.target.value) void handleTrackStatus(job.id, e.target.value);
                    }}
                    className="pp-input text-xs py-1 w-auto"
                  >
                    <option value="">Not tracked</option>
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt.charAt(0).toUpperCase() + opt.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  {job.apply_url && (
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noreferrer"
                      className="pp-btn-secondary text-xs"
                    >
                      Open Posting <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {job.is_owner && !job.is_reference_template && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(job.id)}
                      className="pp-btn-secondary text-xs text-status-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
