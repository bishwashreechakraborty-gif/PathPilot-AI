import { useEffect, useState } from 'react';
import { Cpu, Layers } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, PageHeader, PageSkeleton } from '../components/ui';
import type { ShowcaseResponse } from '../types';

export function ShowcasePage() {
  const [data, setData] = useState<ShowcaseResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'architecture' | 'metrics'>('architecture');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ShowcaseResponse>('/showcase')
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load technical showcase'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton rows={4} />;
  if (error || !data) {
    return <div className="pp-alert-error">{error || 'Unable to load technical showcase.'}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Engineering & ML Telemetry"
        title="PathPilot AI Technical Showcase"
        description="Live runtime inspection of backend architecture, RAG vector storage, multi-agent LangGraph orchestration, and ML evaluation benchmarks."
        actions={
          <Badge tone="accent">
            <Cpu className="h-3.5 w-3.5" /> v{data.platform.version} • {data.platform.llm_mode}
          </Badge>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Embedding Backend</p>
          <p className="text-sm font-semibold text-ink mt-1 truncate">{data.platform.embedding_backend}</p>
          <p className="text-[11px] text-ink-faint">{data.platform.embedding_dimension} dims</p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Indexed Chunks</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{data.platform.indexed_chunks}</p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Seeded Skills / Careers</p>
          <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">
            {data.platform.seeded_skills} / {data.platform.seeded_careers}
          </p>
        </div>
        <div className="pp-card p-4">
          <p className="text-xs text-ink-muted">Configured Model</p>
          <p className="text-sm font-semibold text-ink mt-1 truncate">{data.platform.llm_model}</p>
          <p className="text-[11px] text-ink-faint">{data.platform.environment}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('architecture')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
            activeTab === 'architecture'
              ? 'bg-accent text-accent-ink border-accent'
              : 'bg-surface text-ink-muted border-line hover:text-ink'
          }`}
        >
          System Architecture & Workflows
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('metrics')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
            activeTab === 'metrics'
              ? 'bg-accent text-accent-ink border-accent'
              : 'bg-surface text-ink-muted border-line hover:text-ink'
          }`}
        >
          Live ML & RAG Evaluation Metrics
        </button>
      </div>

      {activeTab === 'architecture' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.architecture_pillars.map((pillar) => (
            <div key={pillar.title} className="pp-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-accent-text" />
                  <h2 className="text-sm font-semibold text-ink">{pillar.title}</h2>
                </div>
                <Badge tone="neutral">{pillar.layer}</Badge>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">{pillar.summary}</p>
              <div className="flex flex-wrap gap-1.5">
                {pillar.components.map((c) => (
                  <Badge key={c} tone="accent">
                    {c}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="pp-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-ink">ML & RAG Benchmark Output</h2>
          <pre className="text-xs bg-subtle border border-line rounded-lg p-4 overflow-x-auto text-ink leading-relaxed">
            {JSON.stringify(data.evaluation_metrics, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
