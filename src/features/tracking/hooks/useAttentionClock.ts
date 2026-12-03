import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

/**
 * Counts the time a screen has the user's attention: the screen is the one in front AND the app is in the
 * foreground. Whenever that stops (the screen loses focus, the app goes to the background, the screen closes, or
 * `key` changes) `onStop` receives the milliseconds counted since the last stop, and the count starts over.
 * Used by useDwell (book page) and useReadingSession (reader).
 */
export function useAttentionClock(onStop: (ms: number) => void, key: unknown) {
  const stop = useRef(onStop);
  useEffect(() => {
    stop.current = onStop;
  });

  const state = useRef<{ focused: boolean; active: boolean; since: number | null; total: number }>({
    focused: false,
    active: AppState.currentState === 'active',
    since: null,
    total: 0,
  });

  const sync = useCallback(() => {
    const s = state.current;
    const running = s.focused && s.active;
    const now = Date.now();
    if (running && s.since === null) {
      s.since = now;
    } else if (!running && s.since !== null) {
      const total = s.total + (now - s.since);
      s.since = null;
      s.total = 0;
      stop.current(total);
    }
  }, []);

  // The cleanup also runs when the screen unmounts or `key` changes, which is what reports the final stretch.
  useFocusEffect(
    useCallback(() => {
      state.current.focused = true;
      sync();
      return () => {
        state.current.focused = false;
        sync();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sync, key]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      state.current.active = status === 'active';
      sync();
    });
    return () => subscription.remove();
  }, [sync]);
}
