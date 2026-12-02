import { View, type StyleProp, type ViewStyle } from 'react-native';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { colors } from '@/styles/colors';

export default function BookCardSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        { overflow: 'hidden', borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10 },
        style,
      ]}
    >
      <View style={{ aspectRatio: 2 / 3, backgroundColor: colors.charcoal10 }} />
      <View style={{ gap: 8, padding: 10 }}>
        <Skeleton width="80%" height={14} />
        <Skeleton width="50%" height={12} />
        <Skeleton width="35%" height={12} />
        <Skeleton width="40%" height={14} />
        <Skeleton height={32} />
      </View>
    </View>
  );
}
