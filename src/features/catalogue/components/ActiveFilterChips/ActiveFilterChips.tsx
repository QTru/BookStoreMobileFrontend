import { Pressable, ScrollView, Text } from 'react-native';
import { X } from 'lucide-react-native';
import type { CatalogueFacets, CatalogueQuery, Category } from '@/types/catalogue.types';
import { formatShortVnd } from '@/utils/formatCurrency';
import { colors } from '@/styles/colors';
import { FORMAT_LABELS, languageLabel } from '../../catalogueLabels';
import type { FilterPatch } from '../../hooks/useCatalogueFilters';

interface ActiveFilterChipsProps {
  query: CatalogueQuery;
  categories: Category[];
  facets: CatalogueFacets;
  onFilterChange: (patch: FilterPatch) => void;
  onClearAll: () => void;
}

interface Chip {
  key: string;
  label: string;
  remove: FilterPatch;
}

function priceLabel(min: number | null, max: number | null) {
  if (min !== null && max !== null) return `${formatShortVnd(min)} – ${formatShortVnd(max)}`;
  if (min !== null) return `From ${formatShortVnd(min)}`;
  return `Up to ${formatShortVnd(max ?? 0)}`;
}

export default function ActiveFilterChips({ query, categories, facets, onFilterChange, onClearAll }: ActiveFilterChipsProps) {
  const nameOf = (list: { id: number; name: string }[], id: number) => list.find((item) => item.id === id)?.name ?? `#${id}`;
  const without = <T,>(list: T[], value: T) => list.filter((item) => item !== value);

  const chips: Chip[] = [
    ...(query.q ? [{ key: 'q', label: `“${query.q}”`, remove: { q: '' } }] : []),
    ...query.categoryIds.map((id) => ({
      key: `cat-${id}`,
      label: nameOf(categories, id),
      remove: { categoryIds: without(query.categoryIds, id) },
    })),
    ...(query.minPrice !== null || query.maxPrice !== null
      ? [{ key: 'price', label: priceLabel(query.minPrice, query.maxPrice), remove: { minPrice: null, maxPrice: null } }]
      : []),
    ...query.formats.map((format) => ({
      key: `fmt-${format}`,
      label: FORMAT_LABELS[format],
      remove: { formats: without(query.formats, format) },
    })),
    ...query.publisherIds.map((id) => ({
      key: `pub-${id}`,
      label: nameOf(facets.publishers, id),
      remove: { publisherIds: without(query.publisherIds, id) },
    })),
    ...query.authorIds.map((id) => ({
      key: `author-${id}`,
      label: nameOf(facets.authors, id),
      remove: { authorIds: without(query.authorIds, id) },
    })),
    ...(query.inStockOnly ? [{ key: 'stock', label: 'In stock', remove: { inStockOnly: false } }] : []),
    ...(query.onSaleOnly ? [{ key: 'sale', label: 'On sale', remove: { onSaleOnly: false } }] : []),
    ...(query.language ? [{ key: 'lang', label: languageLabel(query.language), remove: { language: null } }] : []),
  ];

  if (chips.length === 0) return null;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', gap: 8 }}>
      {chips.map((chip) => (
        <Pressable
          key={chip.key}
          onPress={() => onFilterChange(chip.remove)}
          accessibilityRole="button"
          accessibilityLabel={`Remove filter ${chip.label}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            borderRadius: 999,
            backgroundColor: colors.forest10,
            paddingVertical: 5,
            paddingLeft: 12,
            paddingRight: 8,
          }}
        >
          <Text style={{ fontSize: 13, color: colors.forest }}>{chip.label}</Text>
          <X size={14} color={colors.forest} />
        </Pressable>
      ))}
      <Pressable onPress={onClearAll} accessibilityRole="button" hitSlop={6} style={{ paddingHorizontal: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.accent }}>Clear all</Text>
      </Pressable>
    </ScrollView>
  );
}
