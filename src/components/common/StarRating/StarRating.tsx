import { Text, View } from 'react-native';
import { Star } from 'lucide-react-native';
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View accessible accessibilityRole="image" accessibilityLabel={`Rated ${rating} out of 5`}>
        <View style={{ flexDirection: 'row' }}>{stars(colors.charcoal20)}</View>
        {/* Filled stars clipped to the rating, so 4.3 shows a partial star. */}
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            bottom: 0,
            width: `${Math.min(Math.max(rating / 5, 0), 1) * 100}%`,
            overflow: 'hidden',
            flexDirection: 'row',
          }}
        >
          {stars(colors.amber500).map((star) => (
            <View key={star.key} style={{ flexShrink: 0 }}>
              {star}
            </View>
          ))}
        </View>
      </View>
      {reviewCount !== undefined && <Text style={{ fontSize: 12, color: colors.charcoal60 }}>({reviewCount})</Text>}
    </View>
  );
}
