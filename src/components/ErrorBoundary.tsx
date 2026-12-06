import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected application error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F8FF] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#0A2540]">
              <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Application Error</h2>
                <p className="text-xs text-slate-500">
                  DriveIQ CRM encountered a problem while syncing state.
                </p>
              </div>
            </div>
            <pre className="text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg p-3 overflow-auto max-h-48 text-[#0A2540] whitespace-pre-wrap">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-sm font-medium hover:bg-[#094ED0] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
