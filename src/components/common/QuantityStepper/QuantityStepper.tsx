import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { colors } from '@/styles/colors';

interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  /** 0 lets "−" at 1 (or typing 0) report 0, e.g. to remove a cart line; shows a bin icon at 1. */
  min?: 0 | 1;
  disabled?: boolean;
  size?: 'md' | 'sm';
}

export default function QuantityStepper({ value, max, onChange, min = 1, disabled = false, size = 'md' }: QuantityStepperProps) {
  // Typed text is applied on blur / submit, so clearing the field to type a new number does not commit "0".
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(Math.max(min, n), Math.max(1, max));
  const commitDraft = () => {
    if (draft === null) return;
    const n = Number.parseInt(draft, 10);
    setDraft(null);
    if (Number.isFinite(n) && n !== value) onChange(clamp(n));
  };

  const removes = min === 0 && value <= 1;
  const h = size === 'sm' ? 36 : 44;
  const cell = (off: boolean) => ({ width: 38, height: '100%' as const, alignItems: 'center' as const, justifyContent: 'center' as const, opacity: off ? 0.3 : 1 });

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: h,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: colors.charcoal20,
        borderRadius: 8,
        backgroundColor: colors.white,
      }}
    >
      <Pressable
        onPress={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
        accessibilityRole="button"
        accessibilityLabel={removes ? 'Remove' : 'Decrease quantity'}
        style={cell(disabled || value <= min)}
      >
        {removes ? <Trash2 size={15} color={colors.red600} /> : <Minus size={16} color={colors.charcoal} />}
      </Pressable>
      <TextInput
        value={draft ?? String(value)}
        editable={!disabled}
        keyboardType="number-pad"
        accessibilityLabel="Quantity"
        onChangeText={setDraft}
        onBlur={commitDraft}
        onSubmitEditing={commitDraft}
        style={{
          width: 48,
          height: '100%',
          textAlign: 'center',
          fontSize: 15,
          color: colors.charcoal,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: colors.charcoal20,
          padding: 0,
        }}
      />
      <Pressable
        onPress={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        style={cell(disabled || value >= max)}
      >
        <Plus size={16} color={colors.charcoal} />
      </Pressable>
    </View>
  );
}
