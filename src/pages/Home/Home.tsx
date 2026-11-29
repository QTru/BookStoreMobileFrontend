import Screen from '@/components/common/Screen/Screen';
import { catalogueLink } from '@/features/catalogue/hooks/useCatalogueFilters';
import { useCatalogueMeta } from '@/features/catalogue/hooks/useCatalogueBooks';
import { useSearchBooksQuery } from '@/features/catalogue/services/catalogueApi';
import HeroSection from '@/features/home/components/HeroSection/HeroSection';
import ServicePerks from '@/features/home/components/ServicePerks/ServicePerks';
import BookShelf from '@/features/home/components/BookShelf/BookShelf';
import CategoryGrid from '@/features/home/components/CategoryGrid/CategoryGrid';
import { ForYouShelf } from '@/features/recommendations';
import { HOME_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';

type CatalogueView = ReturnType<typeof catalogueLink>;

// Each shelf is page 1 of a catalogue view. The query comes from catalogueLink(), so it is exactly
// what the catalogue builds for "View all": both screens read the same RTK Query cache entry.
const SHELVES = {
  bestsellers: catalogueLink({ sort: 'bestselling' }),
  newArrivals: catalogueLink({ sort: 'newest' }),
  discounts: catalogueLink({ sort: 'discount', onSaleOnly: true }),
  topRated: catalogueLink({ sort: 'rating' }),
} satisfies Record<string, CatalogueView>;

function CatalogueShelf({ title, shelf }: { title: string; shelf: CatalogueView }) {
  const { data, isLoading, error, refetch } = useSearchBooksQuery(shelf.query, usePolling(HOME_POLL_MS));
  return (
    <BookShelf
      title={title}
      books={data?.content ?? []}
      loading={isLoading}
      error={error ? (error.message ?? 'Failed to load books') : null}
      onRetry={() => void refetch()}
      viewAllTo={shelf.to}
    />
  );
}

export default function Home() {
  const { categories } = useCatalogueMeta();

  return (
    <Screen gap={32}>
      <HeroSection />
      <ServicePerks />
      <ForYouShelf />
      <CatalogueShelf title="Bestsellers" shelf={SHELVES.bestsellers} />
      <CategoryGrid categories={categories} />
      <CatalogueShelf title="New arrivals" shelf={SHELVES.newArrivals} />
      <CatalogueShelf title="Biggest discounts" shelf={SHELVES.discounts} />
      <CatalogueShelf title="Top rated" shelf={SHELVES.topRated} />
    </Screen>
  );
}
