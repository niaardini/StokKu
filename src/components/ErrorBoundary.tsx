import React from 'react';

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
      errorMessage: error.message || 'Ralat tidak dijangka berlaku.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-lg p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-light-error dark:text-dark-error">
              <span className="material-symbols-outlined text-[28px]">error</span>
              <h1 className="font-headline text-headline-md">Ralat Sambungan / Sistem</h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-5 py-2 rounded-[12px] bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Muat Semula
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
