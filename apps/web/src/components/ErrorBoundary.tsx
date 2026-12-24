import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode; /** Optional custom fallback; receives a reset callback. */ fallback?: (reset: () => void) => ReactNode };
type State = { error: Error | null };

/**
 * Catches render errors below it so one broken screen doesn't blank the whole
 * app. Shown at the app root and around each route (keyed by location, so
 * navigating away clears the error).
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surface to the browser console for debugging; no third-party reporter is wired up yet.
    console.error("Render error", error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.reset);
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Something went wrong on this page.</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your data is safe. Try again, or reload the page if the problem persists.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={this.reset}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
