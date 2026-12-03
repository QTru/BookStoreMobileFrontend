/** Events the app reports (POST /api/events). Cart, wishlist and purchase of a signed-in customer are recorded by the backend. */
export type TrackedEventType =
  'SEARCH' | 'FILTER' | 'SORT' | 'IMPRESSION' | 'CLICK' | 'VIEW' | 'READ' | 'CART_ADD' | 'CART_REMOVE';

export interface TrackedEvent {
  /** UUID made here, so a batch sent twice is stored once. */
  eventId: string;
  type: TrackedEventType;
  bookId?: number;
  /** Where it happened: home, search, catalogue, related, suggest, book, ... (a-z, 0-9, _ and -, at most 30). */
  surface?: string;
  /** Rank inside the list the card was shown in (0 is first). */
  position?: number;
  /** The recommendation list the card belonged to. */
  requestId?: string;
  props?: Record<string, unknown>;
}

export type NewTrackedEvent = Omit<TrackedEvent, 'eventId'>;
