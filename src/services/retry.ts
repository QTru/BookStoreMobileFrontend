import { isCancel, type AxiosError, type AxiosInstance } from 'axios';
import axiosRetry from 'axios-retry';

/** Tries after the first one, for a request that failed in a way another try can fix. */
export const RETRY_ATTEMPTS = 3;
/** First wait; it doubles each time (0.5s, 1s, 2s) with a little jitter. */
export const RETRY_BASE_DELAY_MS = 500;
/** Never wait longer than this, even if the server's Retry-After asks for more. */
export const RETRY_MAX_DELAY_MS = 5_000;

const SAFE_METHODS = new Set(['get', 'head', 'options']);
/** Server answers that mean "busy or restarting, try again", not "your request is wrong". */
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
/** POSTs that can be repeated without harm: the event log ignores an event id it already has. */
const IDEMPOTENT_POSTS = ['/api/events'];

/**
 * Whether a failed request is worth sending again. Only requests that are safe to repeat are retried
 * (reads, and the event log), so a checkout or a payment is never sent twice. Cancelled requests
 * (RTK Query aborts them when the arguments change) are never retried, nor are 4xx answers such as a
 * 401 (the base query signs the user out) or a 409 (the screen shows the message).
 */
export function shouldRetry(error: AxiosError): boolean {
  if (isCancel(error) || error.config?.signal?.aborted) return false;

  const method = (error.config?.method ?? 'get').toLowerCase();
  const url = error.config?.url ?? '';
  const repeatable = SAFE_METHODS.has(method) || (method === 'post' && IDEMPOTENT_POSTS.some((p) => url.startsWith(p)));
  if (!repeatable) return false;

  // No answer at all: no connection, DNS or TLS failure, or the request timed out.
  if (!error.response) return true;
  return RETRYABLE_STATUSES.has(error.response.status);
}

/** Retry-After in seconds (the form the backend and proxies use), as milliseconds; null if absent or a date. */
function retryAfterMs(error: AxiosError): number | null {
  const header = error.response?.headers?.['retry-after'];
  const seconds = typeof header === 'string' ? Number(header) : NaN;
  return Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : null;
}

/** Wait before try number `retryCount` (1, 2, 3...): the server's Retry-After if sent, else exponential backoff with jitter. */
export function retryDelay(retryCount: number, error: AxiosError): number {
  const asked = retryAfterMs(error);
  const backoff = RETRY_BASE_DELAY_MS * 2 ** (retryCount - 1);
  const jitter = backoff * 0.2 * Math.random();
  return Math.min(asked ?? backoff + jitter, RETRY_MAX_DELAY_MS);
}

/**
 * Adds automatic retries to an axios instance. RTK Query keeps deciding WHEN to ask again (polling, refetch on
 * focus or reconnect); this only covers a failure inside a single request, so a blip does not show as an error.
 * The whole sequence stays well under the shortest polling interval.
 */
export function installRetry(instance: AxiosInstance): void {
  axiosRetry(instance, {
    retries: RETRY_ATTEMPTS,
    retryCondition: shouldRetry,
    retryDelay,
    // Each try gets the full timeout instead of what is left of the first one.
    shouldResetTimeout: true,
  });
}
