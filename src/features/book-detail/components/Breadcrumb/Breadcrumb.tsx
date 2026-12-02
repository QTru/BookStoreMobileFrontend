import { Pressable, ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import type { Category } from '@/types/catalogue.types';
import { colors } from '@/styles/colors';

interface BreadcrumbProps {
  categories: Category[];
}

/** Literature › Novels: a scrollable chip row; each category opens the catalogue filtered by it. */
export default function Breadcrumb({ categories }: BreadcrumbProps) {
  if (categories.length === 0) return null;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', gap: 4 }}>
      {categories.map((category, index) => {
        const isLast = index === categories.length - 1;
        return (
          <Pressable
            key={category.id}
            onPress={() => router.push(`/catalogue?cat=${category.id}` as never)}
            accessibilityRole="link"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}
          >
            {index > 0 && <ChevronRight size={14} color={colors.charcoal50} />}
            <Text style={{ fontSize: 13, fontWeight: isLast ? '600' : '400', color: isLast ? colors.charcoal : colors.charcoal60 }}>
              {category.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
