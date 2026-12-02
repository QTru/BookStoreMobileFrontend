import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Milliseconds left until the payment deadline (0 once it has passed; null without a deadline). Ticks every second. */
export function usePaymentCountdown(dueAt: string | null | undefined): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!dueAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    // Timers freeze while the app is in the background: catch up as soon as it is active again.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [dueAt]);
  if (!dueAt) return null;
  return Math.max(0, new Date(dueAt).getTime() - now);
}

/** 754000 -> "12:34" */
export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** "14:05" (the deadline's time of day). */
export const formatClock = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
