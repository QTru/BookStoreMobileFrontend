import { useCallback, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { track } from '../tracker';
import { useAttentionClock } from './useAttentionClock';

const MIN_DWELL_MS = 1000;

/**
 * Time spent on a book page, counted only while the page is in front and the app is in the foreground, with how
 * far down the page the reader got. Reported as VIEW each time the reader leaves (another screen, another book,
 * the app to the background, or the page closing). Returns the `onScroll` handler to put on the page's ScrollView.
 */
export function useDwell(bookId: number) {
  const maxScroll = useRef(0);

  useAttentionClock((ms) => {
    const scrolled = maxScroll.current;
    maxScroll.current = 0;
    if (ms < MIN_DWELL_MS) return;
    track({ type: 'VIEW', bookId, surface: 'book', props: { dwellMs: Math.round(ms), maxScrollPct: scrolled } });
  }, bookId);

  return useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const scrollable = contentSize.height - layoutMeasurement.height;
    if (scrollable > 0) {
      maxScroll.current = Math.max(maxScroll.current, Math.min(100, Math.round((contentOffset.y / scrollable) * 100)));
    }
  }, []);
}
