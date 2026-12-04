import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#080D1A] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-2xl">
            <div className="w-11 h-11 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#DC2626] dark:text-[#EF4444] flex items-center justify-center mb-4">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] mb-4 leading-relaxed">
              SmartEdu encountered a runtime or permission error while loading your academic workspace.
            </p>
            <div className="bg-[#F8FAFC] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 mb-6 text-xs font-mono text-[#475569] dark:text-[#94A3B8] break-words max-h-40 overflow-auto">
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] text-white text-sm font-semibold hover:bg-[#5558E6] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
