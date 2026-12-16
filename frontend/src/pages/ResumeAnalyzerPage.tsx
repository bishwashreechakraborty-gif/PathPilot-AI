import { FormEvent, useEffect, useState } from 'react';
import { FileCheck2, FileUp, Sparkles, Trash2 } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import type { ResumeAnalysisItem } from '../types';

export function ResumeAnalyzerPage() {
  const [analyses, setAnalyses] = useState<ResumeAnalysisItem[]>([]);
  const [selected, setSelected] = useState<ResumeAnalysisItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [jobDesc, setJobDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      const items = await api.get<ResumeAnalysisItem[]>('/resumes');
      setAnalyses(items);
      if (items.length > 0 && !selected) {
        setSelected(items[0]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load resume analyses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF resume file to analyze.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (jobDesc.trim()) {
        formData.append('job_description', jobDesc.trim());
      }
      const created = await api.post<ResumeAnalysisItem>('/resumes/analyze', formData);
      setAnalyses((prev) => [created, ...prev]);
      setSelected(created);
      setFile(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Resume analysis failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/resumes/${id}`);
      const remaining = analyses.filter((a) => a.id !== id);
      setAnalyses(remaining);
      if (selected?.id === id) {
        setSelected(remaining[0] || null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to delete resume analysis');
    }
  };

  if (loading) return <PageSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Resume Analyzer"
        title="PDF Resume Parsing & ATS Matcher"
        description="Upload a PDF resume and optionally paste a target job description to evaluate ATS keyword coverage, extracted skills, and tailored improvements."
      />

      {error && <div className="pp-alert-error">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={handleAnalyze} className="pp-card p-5 space-y-4 lg:col-span-1 h-fit">
          <div className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-semibold text-ink">Analyze Resume PDF</h2>
          </div>

          <div>
            <label htmlFor="resume-pdf" className="block text-xs font-medium text-ink mb-1.5">
              Resume PDF (max 10 MB)
            </label>
            <input
              id="resume-pdf"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="pp-input text-xs file:mr-3 file:rounded-md file:border-0 file:bg-subtle file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink"
            />
          </div>

          <div>
            <label htmlFor="resume-jd" className="block text-xs font-medium text-ink mb-1.5">
              Target Job Description (optional)
            </label>
            <textarea
              id="resume-jd"
              rows={5}
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="Paste the target role description or required technical skills..."
              className="pp-input text-xs leading-relaxed"
            />
          </div>

          <button type="submit" disabled={submitting} className="pp-btn-primary w-full text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            {submitting ? 'Extracting & Scoring...' : 'Run ATS Resume Analysis'}
          </button>

          {analyses.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                Saved Analyses ({analyses.length})
              </p>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {analyses.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      selected?.id === item.id
                        ? 'bg-accent-soft border-accent/30 text-ink'
                        : 'bg-subtle border-line text-ink-muted hover:text-ink'
                    }`}
                    onClick={() => setSelected(item)}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{item.filename}</p>
                      <p className="text-[11px] text-ink-faint">ATS {item.ats_score.toFixed(0)}%</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${item.filename}`}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        void handleDelete(item.id);
                      }}
                      className="p-1 text-ink-faint hover:text-status-danger rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="lg:col-span-2 space-y-4">
          {!selected ? (
            <EmptyState
              icon={FileCheck2}
              title="No resume analyzed yet"
              description="Upload your PDF resume on the left to inspect extracted sections, ATS keyword alignment, and actionable suggestions."
            />
          ) : (
            <>
              <div className="pp-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-muted">Latest Selected Resume</p>
                  <h2 className="text-lg font-semibold text-ink">{selected.filename}</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {selected.parsed_sections.page_count} page(s) • {selected.parsed_sections.word_count} words •{' '}
                    {(selected.file_size_bytes / 1024).toFixed(1)} KB
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-ink-faint">ATS Coverage</p>
                    <p className="text-3xl font-semibold text-ink tabular-nums">
                      {selected.ats_score.toFixed(1)}%
                    </p>
                  </div>
                  <Badge tone={selected.ats_score >= 70 ? 'success' : selected.ats_score >= 45 ? 'warning' : 'danger'}>
                    {selected.ats_score >= 70 ? 'Strong Match' : selected.ats_score >= 45 ? 'Moderate' : 'Needs Work'}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="pp-card p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-ink">
                    Matched Keywords ({selected.matched_keywords.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.matched_keywords.length === 0 ? (
                      <p className="text-xs text-ink-muted">No matched keywords extracted.</p>
                    ) : (
                      selected.matched_keywords.map((kw) => (
                        <Badge key={kw} tone="success">
                          {kw}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <div className="pp-card p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-ink">
                    Missing Target Keywords ({selected.missing_keywords.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.missing_keywords.length === 0 ? (
                      <p className="text-xs text-ink-muted">Great coverage—no missing keywords flagged.</p>
                    ) : (
                      selected.missing_keywords.map((kw) => (
                        <Badge key={kw} tone="warning">
                          {kw}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="pp-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">Structured Resume Recommendations</h3>
                <ul className="space-y-2">
                  {selected.recommendations.map((rec, i) => (
                    <li
                      key={i}
                      className="text-xs text-ink bg-subtle border border-line rounded-lg px-3.5 py-2.5 leading-relaxed"
                    >
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pp-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">Detected Skills & Sections</h3>
                <div className="flex flex-wrap gap-1.5">
                  {selected.parsed_sections.skills.map((skill) => (
                    <Badge key={skill} tone="accent">
                      {skill}
                    </Badge>
                  ))}
                </div>
                {Object.keys(selected.parsed_sections.sections_detected || {}).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {Object.entries(selected.parsed_sections.sections_detected).map(([sec, excerpt]) => (
                      <div key={sec} className="rounded-lg border border-line bg-subtle p-3 space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                          {sec}
                        </p>
                        <p className="text-xs text-ink-muted line-clamp-4">{excerpt}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
