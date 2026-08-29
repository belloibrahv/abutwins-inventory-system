'use client';

import React from 'react';

interface State {
  error: Error | null;
}

export class OpsErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="max-w-lg mx-auto mt-16 md-surface p-8 text-center space-y-3">
          <p className="text-sm font-black text-brand-charcoal">This workspace screen failed</p>
          <p className="text-xs text-brand-gray-500">
            The operations ledger is still in this tablet. Reload the page, or restore from Settings if the screen keeps failing.
          </p>
          <button type="button" className="md-btn-primary text-xs" onClick={() => window.location.reload()}>
            Reload workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
