import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { View } from 'tamagui';

/** A horizontal bar track that fills from the left to `pct` (0-100) once on mount (and again if `pct` changes). */
export default function GrowBar({ pct, color, height, delay = 0 }: { pct: number; color: string; height: number; delay?: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withDelay(delay, withTiming(pct, { duration: 600, easing: Easing.out(Easing.cubic) })));
  }, [pct, delay, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.value}%` }));

  return (
    <View self="stretch" h={height} rounded={height / 2} overflow="hidden" bg="charcoal10">
      <Animated.View style={[{ height: '100%', borderRadius: height / 2, backgroundColor: color }, fill]} />
    </View>
  );
}
