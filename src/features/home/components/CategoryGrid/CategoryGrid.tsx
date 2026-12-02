import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import type { CategoryOption } from '@/types/catalogue.types';
import { catalogueLink } from '@/features/catalogue/hooks/useCatalogueFilters';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface CategoryGridProps {
  /** All categories from /filters; only the top-level ones with books are shown. */
  categories: CategoryOption[];
}

const MAX_TILES = 8;

/** Root categories, largest first; each opens the catalogue filtered to it (subcategories included). */
export default function CategoryGrid({ categories }: CategoryGridProps) {
  const roots = categories
    .filter((c) => c.parentId === null && c.bookCount > 0)
    .sort((a, b) => b.bookCount - a.bookCount || a.name.localeCompare(b.name))
    .slice(0, MAX_TILES);

  if (roots.length === 0) return null;

  return (
    <View>
      <Text accessibilityRole="header" style={{ marginBottom: 12, fontFamily: serifFont, fontSize: 22, fontWeight: '700', color: colors.charcoal }}>
        Shop by category
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {roots.map((category) => (
          <Pressable
            key={category.id}
            onPress={() => router.push(catalogueLink({ categoryIds: [category.id] }).to as never)}
            accessibilityRole="link"
            style={{
              flexBasis: '47%',
              flexGrow: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              borderRadius: 8,
              backgroundColor: colors.forest05,
              padding: 14,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: serifFont, fontWeight: '700', color: colors.charcoal }}>
                {category.name}
              </Text>
              <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                {category.bookCount} {category.bookCount === 1 ? 'book' : 'books'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.forest} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
