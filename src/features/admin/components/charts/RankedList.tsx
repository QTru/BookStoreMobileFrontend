import { router } from 'expo-router';
import { Text, View, XStack, YStack } from 'tamagui';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { ChartEmpty } from './ChartTooltip';
import { CHART } from './chartTheme';
import GrowBar from './GrowBar';

export interface RankedItem {
  key: string | number;
  label: string;
  /** Second line under the label. */
  detail?: string;
  value: number;
  /** The figure written at the end of the bar. */
  display: string;
  /** Route path to open when the row is tapped (e.g. '/admin/products/12'). */
  to?: string;
}

/**
 * A ranking drawn as bars: long names (book titles) get a full line each, which a chart axis could not give them,
 * and every row can link to its page.
 */
export default function RankedList({ items, color = CHART.revenue }: { items: RankedItem[]; color?: string }) {
  if (items.length === 0) return <ChartEmpty />;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <YStack gap={12}>
      {items.map((item, index) => {
        const body = (
          <YStack gap={4}>
            <XStack items="baseline" justify="space-between" gap={12}>
              <XStack flex={1} items="baseline" gap={8}>
                <Text w={16} text="right" fontSize={12} color="charcoal50">
                  {index + 1}
                </Text>
                <Text numberOfLines={1} flex={1} text="left" fontSize={14} fontWeight="600" color="charcoal">
                  {item.label}
                </Text>
              </XStack>
              <Text fontSize={14} fontWeight="700" color="charcoal">
                {item.display}
              </Text>
            </XStack>
            <XStack items="center" gap={8} pl={24}>
              <View flex={1}>
                <GrowBar pct={(item.value / max) * 100} color={color} height={8} delay={index * 50} />
              </View>
              {item.detail ? (
                <Text fontSize={12} color="charcoal50">
                  {item.detail}
                </Text>
              ) : null}
            </XStack>
          </YStack>
        );
        return item.to ? (
          <PressableScale
            key={item.key}
            onPress={() => router.push(item.to as never)}
            accessibilityRole="link"
            accessibilityLabel={`${item.label}, ${item.display}`}
            pressedScale={0.98}
          >
            {body}
          </PressableScale>
        ) : (
          <View key={item.key}>{body}</View>
        );
      })}
    </YStack>
  );
}
