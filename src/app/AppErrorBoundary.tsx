import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { TriangleAlert } from "lucide-react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[GLITCH] Unhandled render error", error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="error-fallback">
          <div className="error-fallback__panel">
            <span className="eyebrow eyebrow--primary">Signal corrupted</span>
            <h1>REALITY FAILED TO LOAD</h1>
            <p>
              A runtime error broke the current view. Your local save is untouched. Reload the launcher or return
              to the home screen.
            </p>
            <pre>{this.state.error.message}</pre>
            <div className="error-fallback__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => window.location.reload()}
              >
                <TriangleAlert size={15} aria-hidden="true" />
                Reload GLITCH
              </button>
              <Link className="btn btn--ghost" to="/" onClick={() => this.setState({ error: null })}>
                Return home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
