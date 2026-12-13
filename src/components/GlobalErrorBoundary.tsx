import React from "react";
import { generateClientRefCode } from "../lib/errorMask";

interface GlobalErrorBoundaryProps {
  children: React.ReactNode;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
  refCode: string;
}

/**
 * Top-level React Error Boundary that catches unexpected rendering errors
 * and renders a clean, masked recovery screen without exposing stack traces,
 * component internals, or system details.
 */
export class GlobalErrorBoundary extends React.Component<
  GlobalErrorBoundaryProps,
  GlobalErrorBoundaryState
> {
  declare props: GlobalErrorBoundaryProps;
  state: GlobalErrorBoundaryState;

  constructor(props: GlobalErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, refCode: "" };
  }

  static getDerivedStateFromError(): GlobalErrorBoundaryState {
    return {
      hasError: true,
      refCode: generateClientRefCode(),
    };
  }

  componentDidCatch(): void {
    // Intentionally suppress raw error objects and stack traces from browser output
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleGoHome = (): void => {
    window.location.href = "/";
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-2xl">
            <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <svg
                className="w-7 h-7"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              We encountered an unexpected issue while loading this page. Your
              session and data remain protected. Please refresh or return to the
              homepage.
            </p>
            {this.state.refCode && (
              <p className="text-xs font-mono text-slate-500 mb-6">
                Reference: {this.state.refCode}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GlobalErrorBoundary;
