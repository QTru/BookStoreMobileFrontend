import { useState, type ReactNode } from 'react';
import { ArrowUpDown, Check, SlidersHorizontal } from 'lucide-react-native';
import { Text, View, XStack } from 'tamagui';
import Modal from '@/components/common/Modal/Modal';
import PressableScale from '@/components/common/PressableScale/PressableScale';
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

function ToolbarButton({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button">
      <XStack items="center" gap={6} rounded={6} borderWidth={1} borderColor="charcoal20" bg="white" px={12} py={8}>
        {children}
      </XStack>
    </PressableScale>
  );
}

export default function ResultsToolbar({ totalElements, sort, activeFilterCount, onSortChange, onOpenFilters }: ResultsToolbarProps) {
  const [sortOpen, setSortOpen] = useState(false);

  return (
    <XStack items="center" gap={8}>
      <ToolbarButton onPress={onOpenFilters}>
        <SlidersHorizontal size={16} color={colors.charcoal} />
        <Text fontSize={14} fontWeight="600" color="charcoal">
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </Text>
      </ToolbarButton>

      <ToolbarButton onPress={() => setSortOpen(true)}>
        <ArrowUpDown size={16} color={colors.charcoal} />
        <Text numberOfLines={1} fontSize={14} fontWeight="600" color="charcoal">
          {SORT_LABELS[sort]}
        </Text>
      </ToolbarButton>

      <Text ml="auto" fontSize={13} color="charcoal70">
        {totalElements === null ? 'Loading…' : `${totalElements} ${totalElements === 1 ? 'book' : 'books'}`}
      </Text>

      <Modal open={sortOpen} title="Sort by" onClose={() => setSortOpen(false)} variant="sheet">
        <View>
          {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => {
            const active = option === sort;
            return (
              <PressableScale
                key={option}
                onPress={() => {
                  onSortChange(option);
                  setSortOpen(false);
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: active }}
                pressedScale={0.99}
              >
                <XStack items="center" py={14} borderBottomWidth={1} borderBottomColor="charcoal10">
                  <Text flex={1} fontSize={15} fontWeight={active ? '700' : '400'} color="charcoal" text="left">
                    {SORT_LABELS[option]}
                  </Text>
                  {active && <Check size={18} color={colors.accent} />}
                </XStack>
              </PressableScale>
            );
          })}
        </View>
      </Modal>
    </XStack>
  );
}
