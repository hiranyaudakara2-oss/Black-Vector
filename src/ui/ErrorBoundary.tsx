import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: string;
  compact?: boolean;
  onReset?: () => void;
  onReturnHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[BLACK VECTOR UI Error${this.props.scope ? ` · ${this.props.scope}` : ''}]`, error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.compact) {
      return (
        <div
          role="alert"
          className="fixed bottom-4 left-4 z-[70] max-w-sm bg-[rgba(16,13,13,0.96)] border border-[rgba(222,86,75,0.5)] p-4 rounded-sm text-[#eef2ed]"
        >
          <div className="flex items-center gap-2 text-[#de564b] text-[11px] font-mono-num tracking-[0.16em] uppercase">
            <AlertTriangle size={14} />
            <span>{this.props.scope ?? 'Panel'} Interrupted</span>
          </div>
          <p className="mt-1.5 text-xs text-[#bcc5bc] leading-snug">{this.state.message}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-3 py-1.5 bg-[#8dc46a] text-[#090c0a] text-[11px] font-semibold uppercase tracking-[0.12em] rounded-sm cursor-pointer"
            >
              Retry
            </button>
            {this.props.onReturnHome && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  this.props.onReturnHome?.();
                }}
                className="px-3 py-1.5 border border-[rgba(154,168,152,0.3)] text-[#eef2ed] text-[11px] uppercase tracking-[0.12em] rounded-sm cursor-pointer"
              >
                Main Menu
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        role="alertdialog"
        aria-modal="true"
        className="fixed inset-0 z-[90] bg-[rgba(5,7,8,0.96)] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-md bg-[#101415] border border-[rgba(222,86,75,0.48)] p-7 rounded-sm text-left">
          <div className="flex items-center gap-2 text-[#de564b] text-[11px] font-mono-num tracking-[0.22em] uppercase">
            <AlertTriangle size={15} />
            <span>BLACK VECTOR · Safe Recovery</span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#f1f4f0] uppercase">
            {this.props.scope ? `${this.props.scope} Error` : 'Interface Interrupted'}
          </h2>
          <p className="mt-2 text-sm text-[#bcc5bc] leading-relaxed">
            {this.state.message} Your campaign progress and settings remain safely saved.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full py-2.5 bg-[#8dc46a] hover:bg-[#a0d67d] text-[#090c0a] font-display text-sm font-bold tracking-[0.14em] uppercase rounded-sm cursor-pointer flex items-center justify-center gap-2"
            >
              <RotateCcw size={15} /> Restore Interface
            </button>
            {this.props.onReturnHome && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  this.props.onReturnHome?.();
                }}
                className="w-full py-2.5 bg-[rgba(24,30,29,0.9)] border border-[rgba(154,168,152,0.3)] hover:border-[#8dc46a] text-[#eef2ed] font-display text-sm tracking-[0.14em] uppercase rounded-sm cursor-pointer flex items-center justify-center gap-2"
              >
                <Home size={15} /> Return to Main Menu
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
