import { useEffect, useRef, useState } from 'react';
import { track } from '../tracker';

/** What FlatList passes for each item whose visibility changed (its own type is not exported). */
interface ViewToken {
  item: unknown;
  index?: number | null;
  isViewable: boolean;
}

/** A card counts as seen when at least half of it has stayed on screen for a second. */
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 50, minimumViewTime: 1000 } as const;

interface ImpressionSource<T> {
  surface: string;
  /** The book an item shows (null for items that are not book cards). */
  bookId: (item: T) => number | null;
  /** Recommendation list the cards belong to, if any. */
  requestId?: string;
}

/**
 * Props for a FlatList of book cards that reports one IMPRESSION per card the first time it is seen
 * (`<FlatList {...impressions} />`). An impression without a click is what tells the recommender that a book was
 * passed over. Cards seen again after scrolling away are not counted twice; a new `requestId` or `surface`
 * (a new list) starts counting afresh.
 */
export function useImpressions<T>(source: ImpressionSource<T>) {
  const latest = useRef(source);
  const reported = useRef(new Set<string>());
  useEffect(() => {
    latest.current = source;
  });

  // FlatList does not allow these two to change after the first render, so they are created once.
  const [handlers] = useState(() => ({
    viewabilityConfig: VIEWABILITY_CONFIG,
    onViewableItemsChanged: ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const { surface, bookId, requestId } = latest.current;
      for (const token of viewableItems) {
        if (!token.isViewable) continue;
        const id = bookId(token.item as T);
        if (id === null) continue;
        const key = `${surface}|${requestId ?? ''}|${id}`;
        if (reported.current.has(key)) continue;
        reported.current.add(key);
        track({ type: 'IMPRESSION', bookId: id, surface, position: token.index ?? undefined, requestId });
      }
    },
  }));

  return handlers;
}
