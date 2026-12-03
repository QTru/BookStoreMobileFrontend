import { useIsFocused } from 'expo-router';
import { useAppSelector } from '@/store/hooks';

/**
 * Options for an RTK Query hook that refreshes itself every `intervalMs`:
 * `useGetOrdersQuery(args, usePolling(ORDERS_POLL_MS))`.
 *
 * Polling is switched off while the screen is not the one being looked at (tab screens stay mounted when
 * you switch away), while the app is in the background (`skipPollingIfUnfocused`), and while the phone has no
 * connection (reported by NetInfo in store/index.ts); it resumes by itself, with an immediate refetch on
 * reconnect (`refetchOnReconnect`). Pass `0` to turn it off for a state that no longer changes.
 */
export function usePolling(intervalMs: number) {
  const screenFocused = useIsFocused();
  const online = useAppSelector((state) => state.api.config.online);
  return {
    pollingInterval: screenFocused && online ? intervalMs : 0,
    skipPollingIfUnfocused: true,
  } as const;
}
