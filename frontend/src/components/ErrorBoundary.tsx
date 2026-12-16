import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-canvas p-6">
          <div className="max-w-md w-full pp-card p-8 text-center space-y-4">
            <div className="h-11 w-11 rounded-lg bg-status-danger-bg border border-status-danger-border text-status-danger flex items-center justify-center mx-auto">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold text-ink">Something went wrong</h1>
            <p className="text-xs text-ink-muted">{this.state.message}</p>
            <button onClick={() => window.location.reload()} className="pp-btn-primary mx-auto">
              <RefreshCw className="h-4 w-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
