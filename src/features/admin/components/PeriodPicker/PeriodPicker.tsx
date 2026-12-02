import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { PERIOD_KINDS, type PeriodKind } from '@/features/admin/dashboard/period';
import type { usePeriod } from '@/features/admin/dashboard/usePeriod';
import DateField from '@/features/admin/components/DateField/DateField';
import { colors } from '@/styles/colors';

type Period = ReturnType<typeof usePeriod>;

const arrow = (disabled: boolean) =>
  ({ padding: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10, backgroundColor: colors.white, opacity: disabled ? 0.3 : 1 }) as const;

/**
 * Chooses what the dashboard shows: a day, week, month, quarter or year (with ‹ › to move to the previous or
 * next one) or a custom range of days. Pass the object returned by `usePeriod()`.
 */
export default function PeriodPicker({ period }: { period: Period }) {
  const { kind, label, range, error, todayIso, canNext } = period;

  return (
    <View style={{ gap: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 4, padding: 4 }} accessibilityLabel="Period">
        {PERIOD_KINDS.map((k) => {
          const active = kind === k.kind;
          return (
            <Pressable
              key={k.kind}
              onPress={() => period.setKind(k.kind as PeriodKind)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={{ borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: active ? colors.forest : colors.white, borderWidth: 1, borderColor: active ? colors.forest : colors.charcoal10 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: active ? colors.paper : colors.charcoal70 }}>{k.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {kind === 'custom' ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <DateField label="From" value={range.from} max={range.to < todayIso ? range.to : todayIso} onChange={(v) => v && period.setCustom({ from: v })} />
          </View>
          <View style={{ flex: 1 }}>
            <DateField label="To" value={range.to} min={range.from} max={todayIso} onChange={(v) => v && period.setCustom({ to: v })} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={() => period.step(-1)} accessibilityRole="button" accessibilityLabel={`Previous ${kind}`} style={arrow(false)}>
            <ChevronLeft size={18} color={colors.charcoal70} />
          </Pressable>
          <Text accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '600', color: colors.charcoal }}>
            {label}
          </Text>
          <Pressable onPress={() => period.step(1)} disabled={!canNext} accessibilityRole="button" accessibilityLabel={`Next ${kind}`} style={arrow(!canNext)}>
            <ChevronRight size={18} color={colors.charcoal70} />
          </Pressable>
        </View>
      )}
      {kind !== 'custom' && canNext && (
        <Pressable onPress={period.goToday} accessibilityRole="button" style={{ alignSelf: 'center' }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.forest }}>Current {kind}</Text>
        </Pressable>
      )}

      {error && (
        <Text accessibilityRole="alert" style={{ fontSize: 14, fontWeight: '600', color: colors.red600 }}>
          {error}
        </Text>
      )}
    </View>
  );
}
