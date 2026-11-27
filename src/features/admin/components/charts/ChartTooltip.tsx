import type { ReactNode } from 'react';
import { Text, View, XStack, YStack } from 'tamagui';

export interface TooltipRow {
  label: string;
  value: ReactNode;
  color?: string;
}

/** The small card that describes a chart point (there is no hover on a phone: charts show it under the chart when a point is tapped). */
export function ChartTooltip({ title, rows }: { title?: ReactNode; rows: TooltipRow[] }) {
  return (
    <YStack rounded={8} bg="white" borderWidth={1} borderColor="charcoal10" px={12} py={8} gap={4}>
      {title ? (
        <Text fontSize={14} fontWeight="700" color="charcoal">
          {title}
        </Text>
      ) : null}
      {rows.map((r) => (
        <XStack key={r.label} items="center" justify="space-between" gap={16}>
          <XStack items="center" gap={6}>
            {r.color ? <View w={10} h={10} rounded={2} bg={r.color as never} /> : null}
            <Text fontSize={13} color="charcoal70">
              {r.label}
            </Text>
          </XStack>
          <Text fontSize={13} fontWeight="700" color="charcoal">
            {r.value}
          </Text>
        </XStack>
      ))}
    </YStack>
  );
}

/** Shown in place of a chart when the period has nothing to draw. */
export function ChartEmpty({ children = 'No data in this period.' }: { children?: ReactNode }) {
  return (
    <YStack h={120} items="center" justify="center">
      <Text fontSize={14} color="charcoal50">
        {children}
      </Text>
    </YStack>
  );
}
