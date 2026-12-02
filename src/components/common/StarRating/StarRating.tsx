import { Star } from 'lucide-react-native';
import { Text, View, XStack } from 'tamagui';
import { colors } from '@/styles/colors';

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: number;
}

export default function StarRating({ rating, reviewCount, size = 14 }: StarRatingProps) {
  const stars = (color: string) =>
    Array.from({ length: 5 }, (_, i) => <Star key={i} size={size} color={color} fill={color} strokeWidth={0} />);

  return (
    <XStack items="center" gap={4}>
      <View position="relative" role="img" aria-label={`Rated ${rating} out of 5`}>
        <XStack>{stars(colors.charcoal20)}</XStack>
        {/* Filled stars clipped to the rating, so 4.3 shows a partial star. */}
        <XStack
          position="absolute"
          t={0}
          l={0}
          b={0}
          w={`${Math.min(Math.max(rating / 5, 0), 1) * 100}%` as never}
          overflow="hidden"
        >
          {stars(colors.amber500).map((star) => (
            <View key={star.key} shrink={0}>
              {star}
            </View>
          ))}
        </XStack>
      </View>
      {reviewCount !== undefined && (
        <Text fontSize={12} color="charcoal60">
          ({reviewCount})
        </Text>
      )}
    </XStack>
  );
}
