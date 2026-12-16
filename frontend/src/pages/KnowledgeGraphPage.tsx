import { useEffect, useState } from 'react';
import { Network } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import type { KnowledgeGraphResponse } from '../types';

const TYPE_TONE: Record<string, 'accent' | 'success' | 'warning' | 'neutral'> = {
  career: 'accent',
  skill: 'neutral',
  project: 'success',
  resource: 'warning',
};

export function KnowledgeGraphPage() {
  const [graph, setGraph] = useState<KnowledgeGraphResponse | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<KnowledgeGraphResponse>('/knowledge-graph')
      .then(setGraph)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load knowledge graph'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton rows={4} />;
  if (error || !graph) {
    return <div className="pp-alert-error">{error || 'Unable to load knowledge graph.'}</div>;
  }

  const visibleNodes =
    filterType === 'all' ? graph.nodes : graph.nodes.filter((n) => n.type === filterType);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Knowledge Graph"
        title="Careers, Skills, Projects & Resource Topology"
        description="NetworkX directed graph mapping career targets, skill prerequisites, curated resources, and GitHub projects to rank high-leverage next skills."
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Total Nodes</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{graph.summary.total_nodes}</p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Directed Edges</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{graph.summary.total_edges}</p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Skills Mapped</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{graph.summary.skills_count}</p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">GitHub Projects</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{graph.summary.projects_count}</p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Resources Linked</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{graph.summary.resources_count}</p>
        </div>
      </div>

      <div className="pp-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-accent-text" />
          <h2 className="text-sm font-semibold text-ink">
            Graph-Ranked Unlock Recommendations ({graph.target_career?.name || 'Selected Career'})
          </h2>
        </div>
        {graph.graph_recommendations.length === 0 ? (
          <p className="text-xs text-ink-muted">No prerequisite skill unlocks remaining for your target career.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {graph.graph_recommendations.map((rec) => (
              <div key={rec.skill_slug} className="rounded-lg border border-line bg-subtle p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">{rec.skill_name}</h3>
                  <Badge tone="accent">Priority {rec.graph_priority_score.toFixed(1)}</Badge>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">{rec.reason}</p>
                {rec.unlocks_skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rec.unlocks_skills.map((u) => (
                      <Badge key={u} tone="success">
                        Unlocks: {u}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pp-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Graph Entities ({visibleNodes.length})</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'career', 'skill', 'project', 'resource'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors capitalize ${
                  filterType === t
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-subtle text-ink-muted border-line hover:text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto">
          {visibleNodes.map((node) => (
            <div key={node.id} className="rounded-lg border border-line bg-subtle p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink truncate">{node.label}</span>
                <Badge tone={TYPE_TONE[node.type] || 'neutral'}>{node.type}</Badge>
              </div>
              <p className="text-[11px] text-ink-faint truncate">{node.id}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
