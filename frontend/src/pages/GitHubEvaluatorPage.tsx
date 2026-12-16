import { FormEvent, useEffect, useState } from 'react';
import { ExternalLink, FolderGit2, GitBranch, Star } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import type { GitHubEvaluation } from '../types';

export function GitHubEvaluatorPage() {
  const [history, setHistory] = useState<GitHubEvaluation[]>([]);
  const [selected, setSelected] = useState<GitHubEvaluation | null>(null);
  const [username, setUsername] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<GitHubEvaluation[]>('/github/history')
      .then((list) => {
        setHistory(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load GitHub history'))
      .finally(() => setLoading(false));
  }, []);

  const handleEvaluate = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const headers = token.trim() ? { 'X-GitHub-Token': token.trim() } : undefined;
      const result = await api.post<GitHubEvaluation>(
        '/github/evaluate',
        { github_username: username.trim() },
        headers
      );
      setHistory((prev) => [result, ...prev]);
      setSelected(result);
      setToken('');
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'GitHub evaluation failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="GitHub Portfolio Evaluator"
        title="Live Repository Engineering Audit"
        description="Inspects real public repositories via the GitHub REST API for documentation, automated tests, CI workflows, licenses, and stack diversity."
      />

      {error && <div className="pp-alert-error">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={handleEvaluate} className="pp-card p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-semibold text-ink">Evaluate GitHub Profile</h2>
          </div>

          <div>
            <label htmlFor="gh-user" className="block text-xs font-medium text-ink mb-1">
              GitHub Username
            </label>
            <input
              id="gh-user"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. octocat"
              className="pp-input text-xs"
              required
            />
          </div>

          <div>
            <label htmlFor="gh-pat" className="block text-xs font-medium text-ink mb-1">
              Optional Personal Access Token (never stored)
            </label>
            <input
              id="gh-pat"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Sent via X-GitHub-Token header only"
              className="pp-input text-xs"
            />
            <p className="mt-1 text-[11px] text-ink-faint">
              Used transiently in memory to increase GitHub REST rate limits.
            </p>
          </div>

          <button type="submit" disabled={submitting} className="pp-btn-primary w-full text-xs">
            {submitting ? 'Inspecting Repositories...' : 'Run GitHub Audit'}
          </button>

          {history.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                Audit History ({history.length})
              </p>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {history.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelected(h)}
                    className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors ${
                      selected?.id === h.id
                        ? 'bg-accent-soft border-accent/30 text-ink'
                        : 'bg-subtle border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">@{h.github_username}</span>
                      <Badge tone="accent">{h.portfolio_score.toFixed(0)}%</Badge>
                    </div>
                    <p className="text-[11px] text-ink-faint">{h.repos_analyzed} repositories analyzed</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="lg:col-span-2 space-y-4">
          {!selected ? (
            <EmptyState
              icon={FolderGit2}
              title="No GitHub evaluation run yet"
              description="Enter a public GitHub username to analyze repository READMEs, tests, CI workflows, licenses, and tech stack coverage."
            />
          ) : (
            <>
              <div className="pp-card p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-muted">Evaluated Account</p>
                  <h2 className="text-lg font-semibold text-ink">@{selected.github_username}</h2>
                  <p className="text-xs text-ink-muted">
                    {selected.repos_analyzed} non-fork repositories inspected
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-ink-faint">Portfolio Quality</p>
                  <p className="text-3xl font-semibold text-ink tabular-nums">
                    {selected.portfolio_score.toFixed(1)}%
                  </p>
                </div>
              </div>

              <div className="pp-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">Primary Languages</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(selected.languages_summary).map(([lang, count]) => (
                    <Badge key={lang} tone="accent">
                      {lang} ({count})
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="pp-card p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-ink">Observed Strengths</h3>
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {selected.strengths.map((s, i) => (
                      <li key={i} className="bg-subtle border border-line rounded-lg px-3 py-2">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pp-card p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-ink">Engineering Improvements</h3>
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {selected.improvements.map((s, i) => (
                      <li key={i} className="bg-subtle border border-line rounded-lg px-3 py-2">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink">Analyzed Repositories</h3>
                {selected.repo_details.map((repo) => (
                  <div key={repo.name} className="pp-card p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-accent-text hover:underline inline-flex items-center gap-1.5"
                      >
                        {repo.name} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">
                          <Star className="h-3 w-3" /> {repo.stars}
                        </Badge>
                        <Badge tone={repo.repo_score >= 70 ? 'success' : 'warning'}>
                          Score {repo.repo_score}%
                        </Badge>
                      </div>
                    </div>
                    {repo.description && <p className="text-xs text-ink-muted">{repo.description}</p>}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Badge tone={repo.has_readme ? 'success' : 'danger'}>
                        {repo.has_readme ? 'README' : 'No README'}
                      </Badge>
                      <Badge tone={repo.has_tests ? 'success' : 'warning'}>
                        {repo.has_tests ? 'Tests Found' : 'No Tests Dir'}
                      </Badge>
                      <Badge tone={repo.has_ci ? 'success' : 'neutral'}>
                        {repo.has_ci ? 'CI Workflow' : 'No CI'}
                      </Badge>
                      <Badge tone={repo.has_license ? 'success' : 'neutral'}>
                        {repo.has_license ? 'Licensed' : 'No License'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
