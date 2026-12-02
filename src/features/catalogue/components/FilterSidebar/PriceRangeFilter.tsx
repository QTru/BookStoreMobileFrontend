import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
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
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PRICE_PRESETS.map((preset) => {
          const active = preset.min === min && preset.max === max;
          return (
            <Pressable
              key={preset.label}
              onPress={() => (active ? onChange(null, null) : onChange(preset.min, preset.max))}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={{
                borderRadius: 999,
                borderWidth: 1,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderColor: active ? colors.forest : colors.charcoal20,
                backgroundColor: active ? colors.forest : 'transparent',
              }}
            >
              <Text style={{ fontSize: 13, color: active ? colors.paper : colors.charcoal }}>{preset.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
        <Text style={{ color: colors.charcoal50 }}>–</Text>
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
        <Pressable
          onPress={submit}
          accessibilityRole="button"
          style={{ borderRadius: 6, backgroundColor: colors.forest, paddingHorizontal: 14, paddingVertical: 9 }}
        >
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.paper }}>Go</Text>
        </Pressable>
      </View>
    </View>
  );
}
