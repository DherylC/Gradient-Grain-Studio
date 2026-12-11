import { Component, type ErrorInfo, type ReactNode } from 'react';
import { WarningCircle } from '@phosphor-icons/react';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ChromaGrain ErrorBoundary:', error, info);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="flex h-full w-full flex-col items-center justify-center gap-3 bg-canvas p-6 text-center"
        >
          <WarningCircle size={28} weight="duotone" className="text-danger" aria-hidden="true" />
          <p className="text-sm font-medium text-ink">
            {this.props.fallbackTitle ?? 'Something interrupted rendering'}
          </p>
          <p className="max-w-md text-xs text-ink-muted">{this.state.error.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-hover cursor-pointer"
          >
            Recover view
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
