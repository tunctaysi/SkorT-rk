import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GoleBak UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'var(--bg-canvas, #0b1120)', color: 'var(--text-primary, #f8fafc)' }}
        >
          <div
            className="max-w-md w-full rounded-2xl border p-6 space-y-3"
            style={{
              backgroundColor: 'var(--bg-surface, #111827)',
              borderColor: 'var(--border-strong, #334155)',
            }}
          >
            <h1 className="text-lg font-extrabold">
              Gole<span className="text-red-500">Bak</span>
            </h1>
            <p className="text-sm opacity-80">
              Beklenmeyen bir hata oluştu. Sayfayı yenileyerek tekrar deneyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
