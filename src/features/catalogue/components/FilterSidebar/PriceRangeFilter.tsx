import { useState } from 'react';
import { TextInput } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { colors } from '@/styles/colors';
import { PRICE_PRESETS } from '../../catalogueLabels';

interface PriceRangeFilterProps {
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
}

const toNumber = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
};

const inputStyle = {
  flex: 1,
  minWidth: 0,
  borderRadius: 6,
  borderWidth: 1,
  borderColor: colors.charcoal20,
  backgroundColor: colors.white,
  paddingHorizontal: 10,
  paddingVertical: 8,
  fontSize: 14,
  color: colors.charcoal,
} as const;

// The parent remounts this (key = min-max) when the filter changes, which resets the draft inputs.
export default function PriceRangeFilter({ min, max, onChange }: PriceRangeFilterProps) {
  const [draftMin, setDraftMin] = useState(min?.toString() ?? '');
  const [draftMax, setDraftMax] = useState(max?.toString() ?? '');

  const submit = () => {
    let from = toNumber(draftMin);
    let to = toNumber(draftMax);
    if (from !== null && to !== null && from > to) [from, to] = [to, from];
    onChange(from, to);
  };

  return (
    <YStack gap={12}>
      <XStack flexWrap="wrap" gap={8}>
        {PRICE_PRESETS.map((preset) => {
          const active = preset.min === min && preset.max === max;
          return (
            <PressableScale
              key={preset.label}
              onPress={() => (active ? onChange(null, null) : onChange(preset.min, preset.max))}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <XStack
                rounded={999}
                borderWidth={1}
                px={12}
                py={6}
                borderColor={active ? 'forest' : 'charcoal20'}
                bg={active ? 'forest' : 'transparent'}
              >
                <Text fontSize={13} color={active ? 'paper' : 'charcoal'}>
                  {preset.label}
                </Text>
              </XStack>
            </PressableScale>
          );
        })}
      </XStack>

      <XStack items="center" gap={8}>
        <TextInput
          value={draftMin}
          onChangeText={setDraftMin}
          onSubmitEditing={submit}
          keyboardType="number-pad"
          placeholder="Min ₫"
          placeholderTextColor={colors.charcoal50}
          accessibilityLabel="Minimum price"
          style={inputStyle}
        />
        <Text color="charcoal50">–</Text>
        <TextInput
          value={draftMax}
          onChangeText={setDraftMax}
          onSubmitEditing={submit}
          keyboardType="number-pad"
          placeholder="Max ₫"
          placeholderTextColor={colors.charcoal50}
          accessibilityLabel="Maximum price"
          style={inputStyle}
        />
        <PressableScale onPress={submit} accessibilityRole="button">
          <XStack rounded={6} bg="forest" px={14} py={9}>
            <Text fontSize={14} fontWeight="600" color="paper">
              Go
            </Text>
          </XStack>
        </PressableScale>
      </XStack>
    </YStack>
  );
}
