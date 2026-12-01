import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error:', error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-bg p-6 text-center">
        <div className="max-w-md">
          <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted">An unexpected error occurred while displaying this page. Your saved data is safe.</p>
          <button onClick={() => window.location.assign('/app')} className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand">Reload the app</button>
        </div>
      </div>
    );
  }
}
