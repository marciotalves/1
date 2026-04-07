import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let message = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error?.message || "");
        if (parsed.error && parsed.error.includes("permissions")) {
          message = "You don't have permission to perform this action.";
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#E4E3E0] p-6">
          <div className="max-w-md w-full border border-[#141414] p-8 bg-white rounded-sm shadow-xl">
            <h2 className="text-2xl font-bold italic serif mb-4">System Error</h2>
            <p className="text-lg mb-6 opacity-70">{message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-[#141414] text-[#E4E3E0] py-3 rounded-sm font-bold"
            >
              Restart Agito
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
