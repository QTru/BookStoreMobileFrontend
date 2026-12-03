import axios from 'axios';
import { API_BASE_URL, API_TIMEOUT_MS } from '@/config/env';
import { getAnonymousId, getSessionId } from '@/utils/clientIds';
import { installRetry } from './retry';

/** Error returned by the backend (Spring ProblemDetail) or a network failure. */
export class ApiError extends Error {
  readonly status: number;
  readonly parameter?: string;
  /** The whole ProblemDetail, for errors that carry more (e.g. checkout's 409 has the new quote). */
  readonly body?: unknown;

  constructor(message: string, status: number, parameter?: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.parameter = parameter;
    this.body = body;
  }
}

export type QueryValue = string | number | boolean | null | undefined | (string | number)[];

/**
 * Same rules the backend expects: empty values are left out and arrays are
 * comma-joined (categoryIds=1,2), not repeated or bracketed.
 */
export function serializeParams(params: Record<string, QueryValue> = {}): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '' || value === false) return;
    if (Array.isArray(value)) {
      if (value.length > 0) search.set(key, value.join(','));
    } else {
      search.set(key, String(value));
    }
  });
  return search.toString();
}

/** Shared axios instance for the whole app. */
const api = axios.create({
  baseURL: API_BASE_URL,
  // A hung connection must fail (and be retried) instead of waiting forever.
  timeout: API_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
  paramsSerializer: { serialize: (params) => serializeParams(params as Record<string, QueryValue>) },
});

// Every request says which device and launch it came from; the backend uses this to tie a guest's
// behaviour events to the account after sign-in (see features/tracking).
api.interceptors.request.use(async (config) => {
  config.headers.set('X-Anonymous-Id', await getAnonymousId());
  config.headers.set('X-Session-Id', getSessionId());
  return config;
});

// Failed reads are tried again a few times (services/retry.ts).
installRetry(api);

/** Turns an axios failure into an ApiError (status 0 = server unreachable). */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new ApiError('Cannot reach the server. Please check your connection and try again.', 0);
    }
    const problem = error.response.data as { detail?: string; parameter?: string } | null;
    return new ApiError(
      problem?.detail ?? `Request failed (${error.response.status})`,
      error.response.status,
      problem?.parameter,
      problem ?? undefined,
    );
  }
  return new ApiError(error instanceof Error ? error.message : 'Request failed', 0);
}

export default api;
