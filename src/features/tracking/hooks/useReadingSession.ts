import { useCallback, useRef } from 'react';
import { track } from '../tracker';
import { useAttentionClock } from './useAttentionClock';

const MIN_READING_SECONDS = 5;

/**
 * One reading session in the e-book reader: seconds spent with the reader in front and the app in the foreground,
 * and the part of the book covered (from the first page seen to the furthest one). Reported as READ when the reader
 * is left (or the app goes to the background). Returns the function the reader calls on every page change.
 */
export function useReadingSession(variantId: number, sample: boolean) {
  const pages = useRef<{ from: number; to: number; total: number } | null>(null);

  useAttentionClock((ms) => {
    const covered = pages.current;
    pages.current = null;
    const seconds = Math.round(ms / 1000);
    if (seconds < MIN_READING_SECONDS) return;
    const pct = (page: number) => (covered ? Math.round((page / covered.total) * 100) : 0);
    track({
      type: 'READ',
      surface: sample ? 'sample' : 'library',
      props: {
        variantId,
        seconds,
        fromPct: covered ? pct(covered.from) : 0,
        toPct: covered ? pct(covered.to) : 0,
        ...(sample ? { sample: true } : {}),
      },
    });
  }, `${variantId}:${sample}`);

  return useCallback((page: number, total: number) => {
    const covered = pages.current;
    pages.current = covered
      ? { from: covered.from, to: Math.max(covered.to, page), total }
      : { from: page, to: page, total };
  }, []);
}
