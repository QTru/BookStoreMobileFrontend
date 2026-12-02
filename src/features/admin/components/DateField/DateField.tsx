import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays, X } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import Button from '@/components/common/Button/Button';
import { FieldShell, inputStyle } from '@/components/common/FormField/FormField';
import { parseIso, toIso } from '@/features/admin/dashboard/period';
import { colors } from '@/styles/colors';

interface DateFieldProps {
  label: string;
  /** yyyy-MM-dd, '' for none. */
  value: string;
  onChange: (value: string) => void;
  /** yyyy-MM-dd limits (inclusive). */
  min?: string;
  max?: string;
  /** Shows a clear button when a value is set (for optional dates such as list filters). */
  clearable?: boolean;
  placeholder?: string;
  error?: string | null;
  disabled?: boolean;
}

/**
 * A date as yyyy-MM-dd (what the admin API and the list params use). Android opens the native calendar dialog,
 * iOS an inline calendar in a dialog. Needs `@react-native-community/datetimepicker` (ships in Expo Go, no extra
 * dev-build step beyond the config plugin that `expo install` added to app.json).
 */
export default function DateField({
  label,
  value,
  onChange,
  min,
  max,
  clearable = false,
  placeholder = 'Pick a date',
  error,
  disabled,
}: DateFieldProps) {
  const [iosOpen, setIosOpen] = useState(false);
  const [iosDraft, setIosDraft] = useState<Date>(new Date());
  const current = parseIso(value) ?? parseIso(max ?? '') ?? new Date();
  const minimumDate = (min && parseIso(min)) || undefined;
  const maximumDate = (max && parseIso(max)) || undefined;

  const open = () => {
    if (disabled) return;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        minimumDate,
        maximumDate,
        onValueChange: (_event, date) => onChange(toIso(date)),
      });
    } else {
      setIosDraft(current);
      setIosOpen(true);
    }
  };

  return (
    <FieldShell label={label} error={error}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          onPress={open}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value || 'not set'}`}
          style={[
            inputStyle(error),
            { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: disabled ? 0.5 : 1 },
          ]}
        >
          <CalendarDays size={16} color={colors.charcoal50} />
          <Text style={{ flex: 1, fontSize: 15, color: value ? colors.charcoal : colors.charcoal50 }}>{value || placeholder}</Text>
        </Pressable>
        {clearable && value !== '' && (
          <Pressable onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel={`Clear ${label}`} hitSlop={8} style={{ padding: 8 }}>
            <X size={16} color={colors.charcoal50} />
          </Pressable>
        )}
      </View>
      {Platform.OS === 'ios' && (
        <Modal open={iosOpen} title={label} onClose={() => setIosOpen(false)}>
          <DateTimePicker
            value={iosDraft}
            mode="date"
            display="inline"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onValueChange={(_event, date) => setIosDraft(date)}
          />
          <Button
            fullWidth
            onPress={() => {
              onChange(toIso(iosDraft));
              setIosOpen(false);
            }}
          >
            Done
          </Button>
        </Modal>
      )}
    </FieldShell>
  );
}
