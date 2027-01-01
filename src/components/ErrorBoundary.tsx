import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="storefront flex min-h-screen items-center justify-center bg-cream p-6 text-ink"
        >
          <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-berry" aria-hidden="true" />
            <h1 className="mt-4 text-lg font-extrabold text-ink">حدث خطأ غير متوقع</h1>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              يرجى إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[13px] bg-fresh px-5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-ink"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>إعادة التحميل</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
