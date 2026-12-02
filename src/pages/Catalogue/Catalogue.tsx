import { useState } from 'react';
import { Text, View } from 'react-native';
import Screen from '@/components/common/Screen/Screen';
import SearchBar from '@/components/common/SearchBar/SearchBar';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import { useCatalogueFilters } from '@/features/catalogue/hooks/useCatalogueFilters';
import { useCatalogueBooks, useCatalogueMeta } from '@/features/catalogue/hooks/useCatalogueBooks';
import FilterSidebar from '@/features/catalogue/components/FilterSidebar/FilterSidebar';
import FilterDrawer from '@/features/catalogue/components/FilterDrawer/FilterDrawer';
import ResultsToolbar from '@/features/catalogue/components/ResultsToolbar/ResultsToolbar';
import ActiveFilterChips from '@/features/catalogue/components/ActiveFilterChips/ActiveFilterChips';
import BookGrid from '@/features/catalogue/components/BookGrid/BookGrid';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

export default function Catalogue() {
  const { query, updateFilters, clearFilters, activeFilterCount } = useCatalogueFilters();
  const catalogue = useCatalogueBooks(query);
  const { categories, facets, retry: retryMeta } = useCatalogueMeta();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const retry = () => {
    catalogue.retry();
    retryMeta();
  };

  const header = (
    <View style={{ gap: 12, marginBottom: 4 }}>
      <View>
        <Text style={{ fontFamily: serifFont, fontSize: 26, fontWeight: '700', color: colors.charcoal }}>Catalogue</Text>
        <Text style={{ marginTop: 2, color: colors.charcoal70 }}>
          {query.q ? `Results for “${query.q}”` : 'Browse every title in the store.'}
        </Text>
      </View>

      <SearchBar onSubmit={(q) => updateFilters({ q })} />

      <ResultsToolbar
        totalElements={catalogue.totalElements}
        sort={query.sort}
        activeFilterCount={activeFilterCount}
        onSortChange={(sort) => updateFilters({ sort })}
        onOpenFilters={() => setDrawerOpen(true)}
      />

      <ActiveFilterChips
        query={query}
        categories={categories}
        facets={facets}
        onFilterChange={updateFilters}
        onClearAll={clearFilters}
      />

      {catalogue.error && <ErrorBanner message={catalogue.error} onRetry={retry} />}
    </View>
  );

  return (
    <Screen scroll={false} padded={false}>
      <BookGrid
        header={header}
        books={catalogue.error ? [] : catalogue.books}
        loading={catalogue.loading}
        hasFilters={activeFilterCount > 0}
        hasMore={catalogue.hasMore}
        loadingMore={catalogue.loadingMore}
        loadMoreFailed={catalogue.loadMoreFailed}
        onLoadMore={() => void catalogue.loadMore()}
        onClearFilters={clearFilters}
        onRefresh={retry}
      />

      <FilterDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} resultCount={catalogue.totalElements}>
        <FilterSidebar query={query} categories={categories} facets={facets} onFilterChange={updateFilters} />
      </FilterDrawer>
    </Screen>
  );
}
