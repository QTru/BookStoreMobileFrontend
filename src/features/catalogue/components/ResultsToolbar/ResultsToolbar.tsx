import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowUpDown, Check, SlidersHorizontal } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import type { SortOption } from '@/types/catalogue.types';
import { colors } from '@/styles/colors';
import { SORT_LABELS } from '../../catalogueLabels';

interface ResultsToolbarProps {
  totalElements: number | null;
  sort: SortOption;
  activeFilterCount: number;
  onSortChange: (sort: SortOption) => void;
  onOpenFilters: () => void;
}

const buttonStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
  borderRadius: 6,
  borderWidth: 1,
  borderColor: colors.charcoal20,
  backgroundColor: colors.white,
  paddingHorizontal: 12,
  paddingVertical: 8,
} as const;

export default function ResultsToolbar({ totalElements, sort, activeFilterCount, onSortChange, onOpenFilters }: ResultsToolbarProps) {
  const [sortOpen, setSortOpen] = useState(false);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable onPress={onOpenFilters} accessibilityRole="button" style={buttonStyle}>
        <SlidersHorizontal size={16} color={colors.charcoal} />
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </Text>
      </Pressable>

      <Pressable onPress={() => setSortOpen(true)} accessibilityRole="button" style={buttonStyle}>
        <ArrowUpDown size={16} color={colors.charcoal} />
        <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
          {SORT_LABELS[sort]}
        </Text>
      </Pressable>

      <Text style={{ marginLeft: 'auto', fontSize: 13, color: colors.charcoal70 }}>
        {totalElements === null ? 'Loading…' : `${totalElements} ${totalElements === 1 ? 'book' : 'books'}`}
      </Text>

      <Modal open={sortOpen} title="Sort by" onClose={() => setSortOpen(false)} variant="sheet">
        <View>
          {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => {
            const active = option === sort;
            return (
              <Pressable
                key={option}
                onPress={() => {
                  onSortChange(option);
                  setSortOpen(false);
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: active }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.charcoal10,
                }}
              >
                <Text style={{ flex: 1, fontSize: 15, fontWeight: active ? '700' : '400', color: colors.charcoal }}>
                  {SORT_LABELS[option]}
                </Text>
                {active && <Check size={18} color={colors.accent} />}
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </View>
  );
}
