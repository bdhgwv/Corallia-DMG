import React from 'react';
import { FIREBASE_CONSOLE_UPGRADE_URL } from '../lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuota: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error.message || 'Unexpected error';
    const isQuota = raw.includes('Quota exceeded');
    let friendly = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // Non-JSON error message.
    }
    return { hasError: true, message: friendly, isQuota };
  }

  componentDidCatch(error: Error): void {
    console.error('Corallia ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-[#07324b]/15 bg-white/95 p-7 text-center text-[#07324b] shadow-2xl">
          <h1 className="font-display text-2xl font-bold text-[#052c44]">
            {this.state.isQuota ? 'Daily Sync Limit Reached' : 'Unable to Sync Board'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#245773]">
            {this.state.isQuota
              ? 'Firestore free-tier daily quota has been reached. It resets at midnight Pacific time.'
              : this.state.message}
          </p>
          {this.state.isQuota && (
            <p className="mt-3 text-xs text-[#245773]">
              Upgrade or inspect usage at{' '}
              <a
                href={FIREBASE_CONSOLE_UPGRADE_URL}
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold text-[#0284c7]"
              >
                Firebase Console
              </a>
              .
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-[#ff6b5a] px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105"
          >
            Reload board
          </button>
        </div>
      </div>
    );
  }
}
