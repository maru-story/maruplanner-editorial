'use client';

import { useCallback, useEffect, useState } from 'react';

export interface ApiHealthDependencyStatus {
  status: 'up' | 'down';
  latency: number;
}

export interface ApiHealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  uptime: number;
  dependencies: {
    postgresql: ApiHealthDependencyStatus;
    redis_cache: ApiHealthDependencyStatus;
    redis_pubsub: ApiHealthDependencyStatus;
    websocket: ApiHealthDependencyStatus;
  };
}

type ConnectionState =
  | { kind: 'checking' }
  | { kind: 'online'; status: 'healthy' | 'degraded'; version?: string }
  | { kind: 'unhealthy'; httpStatus: number }
  | { kind: 'offline' };

const DEFAULT_API_URL = 'http://localhost:4000';
const REQUEST_TIMEOUT_MS = 2500;

export function ApiHealthStatus() {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');
  const healthUrl = `${baseUrl}/health`;
  const [state, setState] = useState<ConnectionState>({ kind: 'checking' });

  const checkHealth = useCallback(async () => {
    setState({ kind: 'checking' });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(healthUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<ApiHealthResponse>;

      if (payload.status === 'unhealthy' || !response.ok) {
        setState({ kind: 'unhealthy', httpStatus: response.status });
        return;
      }

      if (payload.status === 'healthy' || payload.status === 'degraded') {
        setState({ kind: 'online', status: payload.status, version: payload.version });
        return;
      }

      setState({ kind: 'online', status: 'healthy', version: payload.version });
    } catch {
      setState({ kind: 'offline' });
    } finally {
      clearTimeout(timer);
    }
  }, [healthUrl]);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const indicator = getStatusPresentation(state);

  return (
    <section
      aria-label="API Connectivity"
      className="border border-current/15 bg-[var(--mp-surface)] px-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="font-accent text-[11px] uppercase tracking-[0.18em] opacity-75">
            Backend API Health
          </p>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`inline-block h-2 w-2 rounded-full ${indicator.dotClass}`}
            />
            <span className="text-sm font-medium">{indicator.label}</span>
          </div>
          <p className="font-accent text-xs opacity-75">GET {healthUrl}</p>
        </div>

        <button
          type="button"
          onClick={() => void checkHealth()}
          className="border border-[var(--mp-text-primary)] px-3.5 py-1.5 font-accent text-xs uppercase tracking-[0.14em] transition-colors hover:bg-[var(--mp-text-primary)] hover:text-[var(--mp-background)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)]"
        >
          Recheck
        </button>
      </div>
    </section>
  );
}

function getStatusPresentation(state: ConnectionState): { label: string; dotClass: string } {
  switch (state.kind) {
    case 'checking':
      return { label: 'Checking connectivity...', dotClass: 'bg-[#8c5a3c]' };
    case 'online': {
      const versionNote = state.version ? ` (v${state.version})` : '';
      if (state.status === 'degraded') {
        return { label: `API Degraded${versionNote}`, dotClass: 'bg-[#a16207]' };
      }
      return { label: `API Healthy${versionNote}`, dotClass: 'bg-[#2f6f4e]' };
    }
    case 'unhealthy':
      return {
        label: `API Unhealthy (HTTP ${state.httpStatus})`,
        dotClass: 'bg-[#991b1b]',
      };
    case 'offline':
      return {
        label: 'API Offline — graceful local fallback active',
        dotClass: 'bg-[#78716c]',
      };
  }
}
