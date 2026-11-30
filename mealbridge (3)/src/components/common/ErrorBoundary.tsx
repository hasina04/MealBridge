import { AlertTriangle } from 'lucide-react';
import React from 'react';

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

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(message) as { error?: string; path?: string };
      if (parsed && parsed.error) {
        message = parsed.path
          ? `Backend error on ${parsed.path}: ${parsed.error}`
          : parsed.error;
      }
    } catch {
      // Keep raw error message
    }
    return { hasError: true, message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5EEDB] text-[#252820] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#B91C1C]/25 bg-[#FAF6EA] rounded-2xl p-8">
            <div className="flex items-center gap-3 text-[#B91C1C]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="font-serif text-2xl font-bold text-[#173D30]">
                Backend Connection or Permission Error
              </h1>
            </div>
            <p className="mt-3 text-sm text-[#252820]/80 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
