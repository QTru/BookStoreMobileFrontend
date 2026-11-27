import { ScrollView } from 'react-native';
import { Text } from 'tamagui';
import { Check } from 'lucide-react-native';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { colors } from '@/styles/colors';

export interface StatusChipOption<V extends string> {
  value: V;
  label: string;
  /** How many rows have this status (shown when the page knows it). */
  count?: number;
}

function Chip({ active, label, count, onPress }: { active: boolean; label: string; count?: number; onPress: () => void }) {
  const fg = active ? colors.paper : colors.charcoal70;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      pressedScale={0.95}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 7,
        backgroundColor: active ? colors.forest : colors.white,
        borderWidth: 1,
        borderColor: active ? colors.forest : colors.charcoal10,
      }}
    >
      {active && <Check size={14} color={fg} />}
      <Text fontSize={14} fontWeight="600" color={fg as never}>
        {label}
      </Text>
      {count !== undefined && (
        <Text fontSize={12} color={fg as never} rounded={999} px={6} overflow="hidden" bg={(active ? 'rgba(250,248,245,0.2)' : 'charcoal10') as never}>
          {count}
        </Text>
      )}
    </PressableScale>
  );
}

/**
 * A scrollable row of status chips above a list. Several can be on at once ("any of"); "All" clears them. The picked
 * statuses are the page's filter, so they come in as `selected` and go out through `onChange`.
 */
export default function StatusChips<V extends string>({
  label,
  options,
  selected,
  onChange,
  totalCount,
}: {
  /** Accessibility label of the group. */
  label: string;
  options: StatusChipOption<V>[];
  selected: V[];
  onChange: (selected: V[]) => void;
  /** The count shown on "All". */
  totalCount?: number;
}) {
  const toggle = (value: V) => onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={label}
      style={{ flexGrow: 0, marginBottom: 12 }}
      contentContainerStyle={{ gap: 6 }}
      keyboardShouldPersistTaps="handled"
    >
      <Chip active={selected.length === 0} label="All" count={totalCount} onPress={() => onChange([])} />
      {options.map((o) => (
        <Chip key={o.value} active={selected.includes(o.value)} label={o.label} count={o.count} onPress={() => toggle(o.value)} />
      ))}
    </ScrollView>
  );
}
