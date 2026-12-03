import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Ids that tell the backend which device and which app launch a request or tracked event came from (headers
 * X-Anonymous-Id and X-Session-Id). The anonymous id is kept on the device and links a guest's activity to the
 * account after sign-in; the session id is new on every launch of the app. If storage fails, the anonymous id
 * lasts until the app is closed.
 */
const ANONYMOUS_KEY = 'bookstore.anonymousId';

/** A random UUID v4. Hermes has no crypto.randomUUID, and these ids are not secrets. */
export function newId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const sessionId = newId();
let anonymousId: Promise<string> | null = null;

export const getSessionId = (): string => sessionId;

/** The device's anonymous id, created on first use (storage is asynchronous, so this returns a promise). */
export function getAnonymousId(): Promise<string> {
  anonymousId ??= (async () => {
    try {
      const existing = await AsyncStorage.getItem(ANONYMOUS_KEY);
      if (existing) return existing;
      const id = newId();
      await AsyncStorage.setItem(ANONYMOUS_KEY, id);
      return id;
    } catch {
      return newId();
    }
  })();
  return anonymousId;
}
