import { ScrollView } from 'react-native';
import { Pressable } from 'react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { PERIOD_KINDS, type PeriodKind } from '@/features/admin/dashboard/period';
import type { usePeriod } from '@/features/admin/dashboard/usePeriod';
import PressableScale from '@/components/common/PressableScale/PressableScale';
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
    <YStack gap={12}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 4, padding: 4 }} accessibilityLabel="Period">
        {PERIOD_KINDS.map((k) => {
          const active = kind === k.kind;
          return (
            <PressableScale
              key={k.kind}
              onPress={() => period.setKind(k.kind as PeriodKind)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              pressedScale={0.95}
              style={{
                borderRadius: 8,
                paddingHorizontal: 14,
                paddingVertical: 8,
                backgroundColor: active ? colors.forest : colors.white,
                borderWidth: 1,
                borderColor: active ? colors.forest : colors.charcoal10,
              }}
            >
              <Text fontSize={14} fontWeight="600" color={active ? 'paper' : 'charcoal70'}>
                {k.label}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      {kind === 'custom' ? (
        <XStack gap={10}>
          <View flex={1}>
            <DateField label="From" value={range.from} max={range.to < todayIso ? range.to : todayIso} onChange={(v) => v && period.setCustom({ from: v })} />
          </View>
          <View flex={1}>
            <DateField label="To" value={range.to} min={range.from} max={todayIso} onChange={(v) => v && period.setCustom({ to: v })} />
          </View>
        </XStack>
      ) : (
        <XStack items="center" gap={8}>
          <PressableScale onPress={() => period.step(-1)} accessibilityRole="button" accessibilityLabel={`Previous ${kind}`} pressedScale={0.92} style={arrow(false)}>
            <ChevronLeft size={18} color={colors.charcoal70} />
          </PressableScale>
          <Text role="status" flex={1} text="center" fontSize={15} fontWeight="600" color="charcoal">
            {label}
          </Text>
          <PressableScale
            onPress={() => period.step(1)}
            disabled={!canNext}
            accessibilityRole="button"
            accessibilityLabel={`Next ${kind}`}
            pressedScale={0.92}
            style={arrow(!canNext)}
          >
            <ChevronRight size={18} color={colors.charcoal70} />
          </PressableScale>
        </XStack>
      )}
      {kind !== 'custom' && canNext && (
        <Pressable onPress={period.goToday} accessibilityRole="button" style={{ alignSelf: 'center' }}>
          <Text fontSize={14} fontWeight="600" color="forest">
            Current {kind}
          </Text>
        </Pressable>
      )}

      {error && (
        <Text role="alert" fontSize={14} fontWeight="600" color="red600">
          {error}
        </Text>
      )}
    </YStack>
  );
}
