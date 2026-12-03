import type { RecommendationReason, RecommendedBook } from '@/types/recommendation.types';

/** One short line for a reason ("Similar to “Title”"); the backend sends the code, the wording is the app's. */
export function reasonLabel(reason: RecommendationReason): string {
  switch (reason.code) {
    case 'SIMILAR_TO':
      return reason.title ? `Similar to “${reason.title}”` : 'Similar to a book you like';
    case 'TRENDING':
      return 'Trending now';
    case 'NEW':
      return 'New arrival';
    case 'POPULAR':
      return 'Popular in the shop';
  }
}

/** The reasons of a card as one line, "Similar to “A” · Popular in the shop". */
export const reasonsText = (reasons: RecommendationReason[]) => reasons.map(reasonLabel).join(' · ');

/** A list is personal when at least one book is there because of a book the visitor likes. */
export const isPersonal = (items: RecommendedBook[]) =>
  items.some((item) => item.reasons.some((reason) => reason.code === 'SIMILAR_TO'));
