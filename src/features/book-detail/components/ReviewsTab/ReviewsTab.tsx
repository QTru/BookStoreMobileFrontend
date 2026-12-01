import { BadgeCheck, MessageSquare, PenLine } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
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
    <YStack gap={12}>
      <XStack items="flex-end" gap={12}>
        <Text style={{ fontFamily: serifFont }} fontSize={44} fontWeight="700" color="charcoal">
          {rating.avgRating.toFixed(1)}
        </Text>
        <YStack pb={6} gap={4}>
          <StarRating rating={rating.avgRating} size={18} />
          <Text fontSize={13} color="charcoal60">
            {plural(rating.reviewCount)}
          </Text>
        </YStack>
      </XStack>
      <YStack gap={6}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = rating.countsByStar[String(star)] ?? 0;
          const percent = rating.reviewCount === 0 ? 0 : (count / rating.reviewCount) * 100;
          return (
            <XStack key={star} items="center" gap={8}>
              <Text w={48} fontSize={13} color="charcoal60" text="left">
                {star} star
              </Text>
              <View flex={1} h={8} rounded={4} overflow="hidden" bg="charcoal10">
                <View w={`${percent}%` as never} h="100%" rounded={4} bg="amber500" />
              </View>
              <Text w={24} text="right" fontSize={13} color="charcoal60">
                {count}
              </Text>
            </XStack>
          );
        })}
      </YStack>
    </YStack>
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
      <Text fontSize={13} fontWeight="600" color="forest">
        Write a review
      </Text>
    </Button>
  );
}

export default function ReviewsTab({ slug, rating }: ReviewsTabProps) {
  const { reviews, loading, loadingMore, hasMore, error, loadMore } = useBookReviews(slug);

  if (rating.reviewCount === 0) {
    return (
      <YStack items="center" gap={8} py={24}>
        <MessageSquare size={32} color={colors.charcoal20} />
        <Text fontWeight="600" color="charcoal">
          No reviews yet
        </Text>
        <Text fontSize={14} text="center" color="charcoal60">
          Be the first to share your thoughts after reading this book.
        </Text>
        <View mt={8}>
          <WriteReviewButton />
        </View>
      </YStack>
    );
  }

  return (
    <YStack gap={20}>
      <RatingSummaryPanel rating={rating} />
      <WriteReviewButton />

      {loading ? (
        <YStack gap={12}>
          <Skeleton height={80} radius={8} />
          <Skeleton height={80} radius={8} />
        </YStack>
      ) : (
        <View>
          {reviews.map((review, index) => (
            <YStack key={review.id} gap={6} py={14} borderTopWidth={index === 0 ? 0 : 1} borderTopColor="charcoal10">
              <XStack flexWrap="wrap" items="center" columnGap={12} rowGap={4}>
                <Text fontWeight="600" color="charcoal">
                  {review.reviewerName}
                </Text>
                {review.verifiedPurchase && (
                  <XStack items="center" gap={4}>
                    <BadgeCheck size={14} color={colors.green700} />
                    <Text fontSize={12} color="green700">
                      Verified purchase
                    </Text>
                  </XStack>
                )}
                <Text fontSize={12} color="charcoal50">
                  {formatDate(review.createdAt)}
                </Text>
              </XStack>
              <StarRating rating={review.rating} />
              {review.comment && (
                <Text lineHeight={1.43} fontSize={14} color="charcoal" text="left">
                  {review.comment}
                </Text>
              )}
            </YStack>
          ))}
        </View>
      )}

      {error && <ErrorBanner message={error} />}
      {hasMore && (
        <Button variant="outline" size="sm" loading={loadingMore} onPress={loadMore}>
          Show more reviews
        </Button>
      )}
    </YStack>
  );
}
