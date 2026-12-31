import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info?.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-dvh bg-[var(--bg-canvas)] text-slate-100 flex items-center justify-center p-6">
        <div
          role="alert"
          className="w-full max-w-sm rounded-2xl bg-[var(--bg-elevated)] border border-[var(--hairline)] p-6 text-center space-y-4"
        >
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-slate-100">Something went wrong</h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              The app ran into an unexpected display error. Reload to pick up right where you left off.
            </p>
          </div>
          {this.state.errorMessage && (
            <p className="text-xs text-slate-500 break-words">{this.state.errorMessage}</p>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="btn-primary w-full"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
