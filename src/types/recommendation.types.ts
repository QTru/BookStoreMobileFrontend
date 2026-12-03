import type { BookSummary } from './catalogue.types';

/**
 * Why a book is recommended. SIMILAR_TO: it resembles a book (bookId, title) the visitor likes or is viewing;
 * TRENDING, POPULAR, NEW: no book is involved.
 */
export interface RecommendationReason {
  code: 'SIMILAR_TO' | 'TRENDING' | 'POPULAR' | 'NEW';
  bookId: number | null;
  title: string | null;
}

export interface RecommendedBook {
  book: BookSummary;
  /** Rank value, higher first (the list is already in this order). */
  score: number;
  /** At most two. */
  reasons: RecommendationReason[];
}

/** A list from GET /api/recommendations/*. requestId goes back with the impressions and clicks of its cards. */
export interface Recommendations {
  requestId: string;
  modelVersion: string;
  items: RecommendedBook[];
}
