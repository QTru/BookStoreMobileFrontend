import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Text, View, XStack } from 'tamagui';
import type { CategoryOption } from '@/types/catalogue.types';
import { catalogueLink } from '@/features/catalogue/hooks/useCatalogueFilters';
import PressableScale from '@/components/common/PressableScale/PressableScale';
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
      <Text role="heading" mb={12} style={{ fontFamily: serifFont }} fontSize={22} fontWeight="700" color="charcoal">
        Shop by category
      </Text>
      <XStack flexWrap="wrap" gap={12}>
        {roots.map((category) => (
          <PressableScale
            key={category.id}
            onPress={() => router.push(catalogueLink({ categoryIds: [category.id] }).to as never)}
            accessibilityRole="link"
            style={{ flexBasis: '47%', flexGrow: 1 }}
          >
            <XStack items="center" justify="space-between" gap={8} rounded={8} bg="forest05" p={14}>
              <View flex={1}>
                <Text numberOfLines={1} style={{ fontFamily: serifFont }} fontWeight="700" color="charcoal" text="left">
                  {category.name}
                </Text>
                <Text fontSize={12} color="charcoal60" text="left">
                  {category.bookCount} {category.bookCount === 1 ? 'book' : 'books'}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.forest} />
            </XStack>
          </PressableScale>
        ))}
      </XStack>
    </View>
  );
}
