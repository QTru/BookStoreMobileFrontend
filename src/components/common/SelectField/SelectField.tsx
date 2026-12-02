import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { colors } from '@/styles/colors';
import { FieldShell, inputStyle } from '../FormField/FormField';
import Modal from '../Modal/Modal';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label: string;
  /** Selected option value ('' for none). */
  value: string;
  options: SelectOption[];
  /** Replaces the web onChange(event): receives the chosen value. */
  onValueChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  hint?: ReactNode;
  optional?: boolean;
  disabled?: boolean;
}

/** Labelled picker: a field that opens a bottom sheet listing the options. */
export default function SelectField({
  label,
  value,
  options,
  onValueChange,
  placeholder = 'Select...',
  error,
  hint,
  optional,
  disabled = false,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <FieldShell label={label} optional={optional} error={error} hint={hint}>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        style={[inputStyle(error), { flexDirection: 'row', alignItems: 'center', opacity: disabled ? 0.5 : 1 }]}
      >
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, color: selected ? colors.charcoal : colors.charcoal50 }}>
          {selected?.label ?? placeholder}
        </Text>
        <ChevronDown size={18} color={colors.charcoal50} />
      </Pressable>

      <Modal open={open} title={label} onClose={() => setOpen(false)} variant="sheet">
        <View>
          {options.map((option) => {
            const active = option.value === value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  onValueChange(option.value);
                  setOpen(false);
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
                  {option.label}
                </Text>
                {active && <Check size={18} color={colors.accent} />}
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </FieldShell>
  );
}
