import { AppState } from 'react-native';
import api from '@/services/api';
import type { NewTrackedEvent, TrackedEvent } from '@/types/tracking.types';
import { newId } from '@/utils/clientIds';

/**
 * Collects behaviour events and sends them to the backend in batches (POST /api/events). Events wait up to FLUSH_MS,
 * and are sent at once when the app goes to the background. The shared axios instance adds the device and launch
 * ids (X-Anonymous-Id, X-Session-Id) and retries a failed send (services/retry.ts; the backend ignores an event id
 * it already has, so a repeat is harmless). Tracking never affects a screen: a send that still fails is put back
 * once and then dropped, and nothing throws.
 */
const FLUSH_MS = 5000;
const MAX_BATCH = 50; // the backend keeps no more than this per request
const MAX_QUEUE = 500;

/** Who is signed in, supplied by the store (this module must not import it). Admins are not tracked. */
export interface TrackerSession {
  token: string | null;
  isAdmin: boolean;
}

let readSession: () => TrackerSession = () => ({ token: null, isAdmin: false });
let queue: TrackedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

export function configureTracker(session: () => TrackerSession) {
  readSession = session;
}

export function track(event: NewTrackedEvent) {
  if (readSession().isAdmin) return;
  queue.push({ eventId: newId(), ...event });
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
  if (queue.length >= MAX_BATCH) flush();
  else if (timer === undefined) timer = setTimeout(flush, FLUSH_MS);
}

/** Sends everything waiting, in batches. Called by the timer and when the app is left. */
export function flush() {
  clearTimeout(timer);
  timer = undefined;
  while (queue.length > 0) void send(queue.splice(0, MAX_BATCH), true);
}

async function send(batch: TrackedEvent[], retry: boolean) {
  const { token } = readSession();
  try {
    await api.post('/api/events', { events: batch }, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    // An expired token is refused: the events still count, as a guest's.
    if (status === 401 && token && retry) return sendAsGuest(batch);
    // Offline or the server is down (after the retries): put the batch back once, behind anything newer.
    if (status === undefined && retry) queue = [...batch, ...queue].slice(-MAX_QUEUE);
  }
}

async function sendAsGuest(batch: TrackedEvent[]) {
  try {
    await api.post('/api/events', { events: batch });
  } catch {
    // dropped
  }
}

AppState.addEventListener('change', (status) => {
  if (status !== 'active') flush();
});
