import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import type { CatalogueFacets, CatalogueQuery, Category } from '@/types/catalogue.types';
import { colors } from '@/styles/colors';
import type { FilterPatch } from '../../hooks/useCatalogueFilters';
import CategoryTree from './CategoryTree';
import PriceRangeFilter from './PriceRangeFilter';
import FormatFilter from './FormatFilter';
import SearchableCheckList from './SearchableCheckList';
import AvailabilityFilter from './AvailabilityFilter';

interface FilterSidebarProps {
  query: CatalogueQuery;
  categories: Category[];
  facets: CatalogueFacets;
  onFilterChange: (patch: FilterPatch) => void;
}

function FilterSection({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.charcoal10, paddingVertical: 14 }}>
      <Pressable
        onPress={() => setOpen((prev) => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Text style={{ fontWeight: '600', fontSize: 15, color: colors.charcoal }}>{title}</Text>
        <ChevronDown size={18} color={colors.charcoal50} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Pressable>
      {open && <View style={{ marginTop: 12 }}>{children}</View>}
    </View>
  );
}

export default function FilterSidebar({ query, categories, facets, onFilterChange }: FilterSidebarProps) {
  return (
    <View>
      <FilterSection title="Categories">
        <CategoryTree
          categories={categories}
          selectedIds={query.categoryIds}
          onChange={(categoryIds) => onFilterChange({ categoryIds })}
        />
      </FilterSection>

      <FilterSection title="Price">
        <PriceRangeFilter
          key={`${query.minPrice}-${query.maxPrice}`}
          min={query.minPrice}
          max={query.maxPrice}
          onChange={(minPrice, maxPrice) => onFilterChange({ minPrice, maxPrice })}
        />
      </FilterSection>

      <FilterSection title="Format">
        <FormatFilter selected={query.formats} onChange={(formats) => onFilterChange({ formats })} />
      </FilterSection>

      <FilterSection title="Availability">
        <AvailabilityFilter
          inStockOnly={query.inStockOnly}
          language={query.language}
          languages={facets.languages}
          onInStockChange={(inStockOnly) => onFilterChange({ inStockOnly })}
          onSaleOnly={query.onSaleOnly}
          onSaleChange={(onSaleOnly) => onFilterChange({ onSaleOnly })}
          onLanguageChange={(language) => onFilterChange({ language })}
        />
      </FilterSection>

      <FilterSection title="Publisher" defaultOpen={query.publisherIds.length > 0}>
        <SearchableCheckList
          label="Publishers"
          options={facets.publishers}
          selectedIds={query.publisherIds}
          onChange={(publisherIds) => onFilterChange({ publisherIds })}
        />
      </FilterSection>

      <FilterSection title="Author" defaultOpen={query.authorIds.length > 0}>
        <SearchableCheckList
          label="Authors"
          options={facets.authors}
          selectedIds={query.authorIds}
          onChange={(authorIds) => onFilterChange({ authorIds })}
        />
      </FilterSection>
    </View>
  );
}
