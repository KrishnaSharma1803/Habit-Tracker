import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-base)' }}>
          <div className="glass-card p-8 max-w-md w-full text-center space-y-4">
            <span className="text-5xl">💥</span>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-heading)' }}>Something went wrong</h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {this.state.error?.message || 'An unexpected error occurred.'}
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={this.handleReset} className="btn-primary">Try Again</button>
              <button onClick={() => (window.location.href = '/')} className="btn-ghost">Go Home</button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
