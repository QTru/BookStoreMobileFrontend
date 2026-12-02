import { Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors } from '@/styles/colors';

interface PaginationProps {
  /** 1-based. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** 1 … 4 5 [6] 7 8 … 20 — first, last and two neighbours of the current page. */
function getPageItems(page: number, totalPages: number): (number | 'gap')[] {
  const pages = new Set([1, totalPages, page - 2, page - 1, page, page + 1, page + 2]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const items: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    const previous = sorted[i - 1];
    if (previous !== undefined && p - previous === 2) items.push(previous + 1);
    else if (previous !== undefined && p - previous > 2) items.push('gap');
    items.push(p);
  });
  return items;
}

const cell = { minWidth: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 6, paddingHorizontal: 8 } as const;

/**
 * Numbered pages, kept for parity with the web. Long lists on mobile usually use infinite scroll
 * with <LoadMore> instead.
 */
export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <View accessibilityRole="toolbar" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Pressable
        onPress={() => onPageChange(page - 1)}
        disabled={page === 1}
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        style={[cell, { opacity: page === 1 ? 0.4 : 1 }]}
      >
        <ChevronLeft size={18} color={colors.charcoal} />
      </Pressable>

      {getPageItems(page, totalPages).map((item, i) =>
        item === 'gap' ? (
          <Text key={`gap-${i}`} style={{ paddingHorizontal: 4, color: colors.charcoal50 }}>
            …
          </Text>
        ) : (
          <Pressable
            key={item}
            onPress={() => onPageChange(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: item === page }}
            style={[cell, item === page ? { backgroundColor: colors.forest } : null]}
          >
            <Text style={{ fontSize: 14, fontWeight: item === page ? '600' : '400', color: item === page ? colors.paper : colors.charcoal }}>
              {item}
            </Text>
          </Pressable>
        ),
      )}

      <Pressable
        onPress={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        accessibilityRole="button"
        accessibilityLabel="Next page"
        style={[cell, { opacity: page === totalPages ? 0.4 : 1 }]}
      >
        <ChevronRight size={18} color={colors.charcoal} />
      </Pressable>
    </View>
  );
}
