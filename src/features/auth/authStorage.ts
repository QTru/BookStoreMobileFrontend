import * as SecureStore from 'expo-secure-store';
import type { AuthUser } from '@/types/auth.types';
import { signedOut, type AuthState } from './authSlice';

/**
 * The session (token + account) is kept in the device's secure storage (Keychain / Keystore) when the
 * customer chose "Remember me"; otherwise it lives only in memory until the app is closed.
 */
export const AUTH_STORAGE_KEY = 'bookstore.auth.v1';

interface SavedSession {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

const isSession = (value: unknown): value is SavedSession => {
  const v = value as Partial<SavedSession> | null;
  return (
    typeof v?.token === 'string' &&
    typeof v.expiresAt === 'string' &&
    typeof v.user === 'object' &&
    v.user !== null &&
    typeof v.user.email === 'string'
  );
};

const notExpired = (expiresAt: string) => {
  const time = Date.parse(expiresAt);
  // A minute of margin so a token does not expire in the middle of a request.
  return Number.isFinite(time) && time - 60_000 > Date.now();
};

/** Parses a saved session; null when missing, malformed or expired. */
export function parseSession(raw: string | null, remember: boolean): AuthState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isSession(parsed) || !notExpired(parsed.expiresAt)) return null;
    return { token: parsed.token, expiresAt: parsed.expiresAt, user: parsed.user, remember, loggedOutByUser: false };
  } catch {
    return null;
  }
}

/** The remembered session, or signed out when there is none (or it expired). */
export async function loadAuth(): Promise<AuthState> {
  try {
    return parseSession(await SecureStore.getItemAsync(AUTH_STORAGE_KEY), true) ?? signedOut;
  } catch {
    return signedOut;
  }
}

/** Writes are queued so a quick login then logout cannot finish in the wrong order. */
let writes: Promise<void> = Promise.resolve();

export function saveAuth(state: AuthState): Promise<void> {
  writes = writes.then(async () => {
    try {
      if (!state.token || !state.expiresAt || !state.user || !state.remember) {
        await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
        return;
      }
      const session: SavedSession = { token: state.token, expiresAt: state.expiresAt, user: state.user };
      await SecureStore.setItemAsync(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Storage unavailable: the session lasts until the app is closed.
    }
  });
  return writes;
}
