import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, View, XStack, YStack } from 'tamagui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { BookX, ChevronLeft } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import StarRating from '@/components/common/StarRating/StarRating';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import type { BookDetail as BookDetailData, Variant } from '@/types/bookDetail.types';
import { useGetBookDetailQuery, useGetRelatedBooksQuery } from '@/features/book-detail/services/bookDetailApi';
import { ROLE_LABELS, defaultVariant } from '@/features/book-detail/bookDetailLabels';
import Breadcrumb from '@/features/book-detail/components/Breadcrumb/Breadcrumb';
import VariantSelector from '@/features/book-detail/components/VariantSelector/VariantSelector';
import PurchasePanel, { PurchaseBar } from '@/features/book-detail/components/PurchasePanel/PurchasePanel';
import DetailTabs from '@/features/book-detail/components/DetailTabs/DetailTabs';
import SpecsTab from '@/features/book-detail/components/SpecsTab/SpecsTab';
import ReviewsTab from '@/features/book-detail/components/ReviewsTab/ReviewsTab';
import RelatedBooks from '@/features/book-detail/components/RelatedBooks/RelatedBooks';
import HeartButton from '@/features/book-detail/components/HeartButton/HeartButton';
import { SimilarBooksShelf } from '@/features/recommendations';
import { useDwell } from '@/features/tracking';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Back arrow (replaces the web breadcrumb) with an optional right-hand slot. */
function TopBar({ right }: { right?: ReactNode }) {
  return (
    <XStack items="center" justify="space-between" px={8} h={48}>
      <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} style={{ padding: 8 }}>
        <ChevronLeft size={24} color={colors.charcoal} />
      </Pressable>
      {right}
    </XStack>
  );
}

export default function BookDetail() {
  const params = useLocalSearchParams<{ slug?: string; variant?: string }>();
  const slug = params.slug ?? '';
  // Cached per slug; refetched when the app returns to the foreground (price / stock may have changed).
  const { data: book, currentData, isFetching, error, refetch } = useGetBookDetailQuery(slug, { skip: !slug });

  // currentData is undefined while a different book is loading.
  if (isFetching && currentData === undefined) return <BookDetailSkeleton />;

  if (error && 'status' in error && error.status === 404) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.paper }}>
        <TopBar />
        <EmptyState
          icon={BookX}
          title="Book not found"
          text="This book does not exist or is no longer for sale."
          action={<Button onPress={() => router.replace('/catalogue')}>Browse the catalogue</Button>}
        />
      </SafeAreaView>
    );
  }

  if (error || !book) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.paper }}>
        <TopBar />
        <View p={16}>
          <ErrorBanner message={error?.message ?? 'Failed to load the book.'} onRetry={() => void refetch()} />
        </View>
      </SafeAreaView>
    );
  }

  // key: a different book starts with fresh tab / quantity state.
  return <BookDetailView key={slug} book={book} requestedVariant={Number(params.variant)} />;
}

function BookDetailView({ book, requestedVariant }: { book: BookDetailData; requestedVariant: number }) {
  const [activeTab, setActiveTab] = useState('description');
  const [selectedId, setSelectedId] = useState(requestedVariant);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const tabsY = useRef(0);
  const related = useGetRelatedBooksQuery(book.slug);
  const onScroll = useDwell(book.id);

  const variant: Variant | undefined = book.variants.find((v) => v.id === selectedId) ?? defaultVariant(book.variants);

  const showReviews = () => {
    setActiveTab('reviews');
    scrollRef.current?.scrollTo({ y: tabsY.current, animated: true });
  };

  const authors = book.contributors.filter((c) => c.role === 'AUTHOR');
  const otherContributors = book.contributors.filter((c) => c.role !== 'AUTHOR');

  if (!variant) return null; // The API never returns a book without variants.

  const byline = [
    authors.length > 0 ? `by ${authors.map((a) => a.name).join(', ')}` : null,
    ...otherContributors.map((c) => `${ROLE_LABELS[c.role]}: ${c.name}`),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar right={<HeartButton bookId={book.id} />} />

      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={100}
        contentContainerStyle={{ padding: 16, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <Breadcrumb categories={book.breadcrumb} />

        <Animated.View entering={FadeInDown.duration(220)}>
          <BookCover
            key={book.coverImageUrl}
            src={book.coverImageUrl}
            title={book.title}
            iconSize={64}
            style={{ width: 180, alignSelf: 'center', borderRadius: 8 }}
          />
        </Animated.View>

        <YStack gap={8}>
          <Text role="heading" style={{ fontFamily: serifFont }} lineHeight={1.23} fontSize={26} fontWeight="700" color="charcoal" text="left">
            {book.title}
          </Text>
          {byline !== '' && (
            <Text fontSize={15} color="charcoal70" text="left">
              {byline}
            </Text>
          )}
          {book.rating.reviewCount > 0 ? (
            <Pressable onPress={showReviews} accessibilityRole="button">
              <XStack items="center" gap={8}>
                <StarRating rating={book.rating.avgRating} size={16} />
                <Text fontSize={14} fontWeight="600" color="charcoal">
                  {book.rating.avgRating.toFixed(1)}
                </Text>
                <Text fontSize={14} color="charcoal60" textDecorationLine="underline">
                  {book.rating.reviewCount} {book.rating.reviewCount === 1 ? 'review' : 'reviews'}
                </Text>
              </XStack>
            </Pressable>
          ) : (
            <Text fontSize={14} color="charcoal50" text="left">
              No reviews yet
            </Text>
          )}
        </YStack>

        <VariantSelector variants={book.variants} selectedId={variant.id} onSelect={(next) => setSelectedId(next.id)} />

        <PurchasePanel variant={variant} slug={book.slug} title={book.title} />

        <View onLayout={(event) => (tabsY.current = event.nativeEvent.layout.y)}>
          <DetailTabs
            activeId={activeTab}
            onChange={setActiveTab}
            tabs={[
              {
                id: 'description',
                label: 'Description',
                content: book.description ? (
                  <Text lineHeight={1.53} fontSize={15} color="charcoal" text="left">
                    {book.description}
                  </Text>
                ) : (
                  <Text color="charcoal50" text="left">
                    No description available.
                  </Text>
                ),
              },
              { id: 'details', label: 'Details', content: <SpecsTab book={book} variant={variant} /> },
              {
                id: 'reviews',
                label: `Reviews (${book.rating.reviewCount})`,
                content: <ReviewsTab slug={book.slug} rating={book.rating} />,
              },
            ]}
          />
        </View>

        <SimilarBooksShelf slug={book.slug} />

        {related.data && (
          <>
            <RelatedBooks title="More by this author" books={related.data.sameAuthor} />
            <RelatedBooks title="More in this category" books={related.data.sameCategory} />
          </>
        )}
      </ScrollView>

      <PurchaseBar key={variant.id} variant={variant} slug={book.slug} title={book.title} />
    </SafeAreaView>
  );
}

function BookDetailSkeleton() {
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.paper }} accessibilityLabel="Loading book">
      <TopBar />
      <YStack p={16} gap={16}>
        <Skeleton width={180} height={270} radius={8} style={{ alignSelf: 'center' }} />
        <Skeleton height={28} width="75%" />
        <Skeleton height={16} width="50%" />
        <XStack gap={8}>
          <Skeleton width={110} height={60} radius={8} />
          <Skeleton width={110} height={60} radius={8} />
        </XStack>
        <ActivityIndicator color={colors.accent} />
      </YStack>
    </SafeAreaView>
  );
}
