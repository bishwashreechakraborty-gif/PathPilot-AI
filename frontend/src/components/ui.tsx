import React from 'react';
import type { LucideIcon } from 'lucide-react';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
      <div className="space-y-1 min-w-0">
        {eyebrow && <p className="pp-eyebrow">{eyebrow}</p>}
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
}) {
  const styles: Record<typeof tone, string> = {
    neutral: 'bg-subtle text-ink-muted border-line',
    accent: 'bg-accent-soft text-accent-text border-accent/25',
    success: 'bg-status-success-bg text-status-success border-status-success-border',
    warning: 'bg-status-warning-bg text-status-warning border-status-warning-border',
    danger: 'bg-status-danger-bg text-status-danger border-status-danger-border',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="pp-card p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="h-11 w-11 rounded-lg bg-subtle border border-line flex items-center justify-center text-ink-muted">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs text-ink-muted leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading content">
      <div className="h-16 rounded-xl bg-subtle border border-line" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(rows)].map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-subtle border border-line" />
        ))}
      </div>
    </div>
  );
}
