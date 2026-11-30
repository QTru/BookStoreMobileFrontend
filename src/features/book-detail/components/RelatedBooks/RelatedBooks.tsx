import BookShelf from '@/features/home/components/BookShelf/BookShelf';
import type { BookSummary } from '@/types/catalogue.types';

interface RelatedBooksProps {
  title: string;
  books: BookSummary[];
}

const noop = () => undefined;

/** A horizontal shelf of catalogue cards (impressions and clicks reported as surface 'related'); nothing when empty. */
export default function RelatedBooks({ title, books }: RelatedBooksProps) {
  if (books.length === 0) return null;
  return <BookShelf title={title} books={books} loading={false} error={null} onRetry={noop} surface="related" />;
}
