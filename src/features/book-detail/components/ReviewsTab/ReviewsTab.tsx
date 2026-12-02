import { Text, View } from 'react-native';
import { BadgeCheck, MessageSquare, PenLine } from 'lucide-react-native';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { useRequireAuth } from '@/features/auth/hooks/useRequireAuth';
import StarRating from '@/components/common/StarRating/StarRating';
import Button from '@/components/common/Button/Button';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import type { RatingSummary } from '@/types/bookDetail.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';
import { useBookReviews } from '../../hooks/useBookReviews';

interface ReviewsTabProps {
  slug: string;
  rating: RatingSummary;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const plural = (count: number) => `${count} ${count === 1 ? 'review' : 'reviews'}`;

function RatingSummaryPanel({ rating }: { rating: RatingSummary }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Text style={{ fontFamily: serifFont, fontSize: 44, fontWeight: '700', color: colors.charcoal }}>
          {rating.avgRating.toFixed(1)}
        </Text>
        <View style={{ paddingBottom: 6, gap: 4 }}>
          <StarRating rating={rating.avgRating} size={18} />
          <Text style={{ fontSize: 13, color: colors.charcoal60 }}>{plural(rating.reviewCount)}</Text>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = rating.countsByStar[String(star)] ?? 0;
          const percent = rating.reviewCount === 0 ? 0 : (count / rating.reviewCount) * 100;
          return (
            <View key={star} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ width: 48, fontSize: 13, color: colors.charcoal60 }}>{star} star</Text>
              <View style={{ flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.charcoal10 }}>
                <View style={{ width: `${percent}%`, height: '100%', borderRadius: 4, backgroundColor: colors.amber500 }} />
              </View>
              <Text style={{ width: 24, textAlign: 'right', fontSize: 13, color: colors.charcoal60 }}>{count}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Reviews need an account: guests are sent to log in and come back here. */
function WriteReviewButton() {
  const requireAuth = useRequireAuth();
  const dispatch = useAppDispatch();
  return (
    <Button
      variant="outline"
      size="sm"
      icon={<PenLine size={16} color={colors.forest} />}
      onPress={() => {
        // The backend has no endpoint for posting reviews yet (same as the web app).
        if (requireAuth()) dispatch(showToast({ message: 'Writing reviews is coming soon.' }));
      }}
      style={{ borderColor: colors.forest }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.forest }}>Write a review</Text>
    </Button>
  );
}

export default function ReviewsTab({ slug, rating }: ReviewsTabProps) {
  const { reviews, loading, loadingMore, hasMore, error, loadMore } = useBookReviews(slug);

  if (rating.reviewCount === 0) {
    return (
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
        <MessageSquare size={32} color={colors.charcoal20} />
        <Text style={{ fontWeight: '600', color: colors.charcoal }}>No reviews yet</Text>
        <Text style={{ fontSize: 14, textAlign: 'center', color: colors.charcoal60 }}>
          Be the first to share your thoughts after reading this book.
        </Text>
        <View style={{ marginTop: 8 }}>
          <WriteReviewButton />
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: 20 }}>
      <RatingSummaryPanel rating={rating} />
      <WriteReviewButton />

      {loading ? (
        <View style={{ gap: 12 }}>
          <Skeleton height={80} radius={8} />
          <Skeleton height={80} radius={8} />
        </View>
      ) : (
        <View>
          {reviews.map((review, index) => (
            <View
              key={review.id}
              style={{
                gap: 6,
                paddingVertical: 14,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.charcoal10,
              }}
            >
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4 }}>
                <Text style={{ fontWeight: '600', color: colors.charcoal }}>{review.reviewerName}</Text>
                {review.verifiedPurchase && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <BadgeCheck size={14} color={colors.green700} />
                    <Text style={{ fontSize: 12, color: colors.green700 }}>Verified purchase</Text>
                  </View>
                )}
                <Text style={{ fontSize: 12, color: colors.charcoal50 }}>{formatDate(review.createdAt)}</Text>
              </View>
              <StarRating rating={review.rating} />
              {review.comment && <Text style={{ fontSize: 14, lineHeight: 20, color: colors.charcoal }}>{review.comment}</Text>}
            </View>
          ))}
        </View>
      )}

      {error && <ErrorBanner message={error} />}
      {hasMore && (
        <Button variant="outline" size="sm" loading={loadingMore} onPress={loadMore}>
          Show more reviews
        </Button>
      )}
    </View>
  );
}
