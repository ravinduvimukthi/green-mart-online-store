import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F0FDF4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE8E0] rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-[#14532D] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4A6353] mb-6 leading-relaxed">
              Green Mart encountered an unexpected issue while rendering this view. Please reload the page to continue shopping.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#218838] text-white text-sm font-medium rounded-lg hover:bg-[#1B722E] transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
