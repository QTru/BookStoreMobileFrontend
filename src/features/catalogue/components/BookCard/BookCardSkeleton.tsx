import { type StyleProp, type ViewStyle } from 'react-native';
import { View, YStack } from 'tamagui';
import Skeleton from '@/components/common/Skeleton/Skeleton';

export default function BookCardSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View overflow="hidden" rounded={8} bg="white" borderWidth={1} borderColor="charcoal10" style={style}>
      <View bg="charcoal10" style={{ aspectRatio: 2 / 3 }} />
      <YStack gap={8} p={10}>
        <Skeleton width="80%" height={14} />
        <Skeleton width="50%" height={12} />
        <Skeleton width="35%" height={12} />
        <Skeleton width="40%" height={14} />
        <Skeleton height={32} />
      </YStack>
    </View>
  );
}
