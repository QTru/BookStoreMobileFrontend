import { useState } from 'react';
import { Pressable, TextInput } from 'react-native';
import { Text, View, YStack } from 'tamagui';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import type { FacetOption } from '@/types/catalogue.types';
import { normalizeText } from '@/utils/normalizeText';
import { colors } from '@/styles/colors';

interface SearchableCheckListProps {
  label: string;
  options: FacetOption[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

const VISIBLE_COUNT = 5;

const normalize = normalizeText;

/** Checkbox list for publishers / authors, with a search box once the list gets long. */
export default function SearchableCheckList({ label, options, selectedIds, onChange }: SearchableCheckListProps) {
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  const filtered = options.filter((option) => normalize(option.name).includes(normalize(search.trim())));
  // Selected options first, so they never hide behind "Show more".
  const ordered = [...filtered].sort(
    (a, b) => Number(selectedIds.includes(b.id)) - Number(selectedIds.includes(a.id)),
  );
  const visible = showAll || search ? ordered : ordered.slice(0, VISIBLE_COUNT);

  const toggle = (id: number, checked: boolean) =>
    onChange(checked ? [...selectedIds, id] : selectedIds.filter((s) => s !== id));

  return (
    <YStack gap={8}>
      {options.length > VISIBLE_COUNT + 1 && (
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={`Search ${label.toLowerCase()}...`}
          placeholderTextColor={colors.charcoal50}
          accessibilityLabel={`Search ${label.toLowerCase()}`}
          autoCorrect={false}
          style={{
            borderRadius: 6,
            borderWidth: 1,
            borderColor: colors.charcoal20,
            backgroundColor: colors.white,
            paddingHorizontal: 10,
            paddingVertical: 8,
            fontSize: 14,
            color: colors.charcoal,
          }}
        />
      )}

      <View>
        {visible.map((option) => (
          <Checkbox key={option.id} checked={selectedIds.includes(option.id)} onChange={(checked) => toggle(option.id, checked)}>
            {option.name}
          </Checkbox>
        ))}
        {visible.length === 0 && (
          <Text py={4} fontSize={14} color="charcoal50">
            No matches
          </Text>
        )}
      </View>

      {!search && ordered.length > VISIBLE_COUNT && (
        <Pressable onPress={() => setShowAll((prev) => !prev)} accessibilityRole="button" hitSlop={8}>
          <Text fontSize={14} fontWeight="600" color="accent">
            {showAll ? 'Show less' : `Show ${ordered.length - VISIBLE_COUNT} more`}
          </Text>
        </Pressable>
      )}
    </YStack>
  );
}
