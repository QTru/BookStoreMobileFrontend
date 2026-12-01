import { useState } from 'react';
import { FlatList, Pressable, RefreshControl } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { Text, View, XStack, YStack } from 'tamagui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, Heart, ShoppingCart } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectUser } from '@/features/auth/authSlice';
import { showToast } from '@/store/slices/toastSlice';
import { useGetWishlistQuery, useSetWishlistedMutation } from '@/features/wishlist/services/wishlistApi';
import FormatPicker from '@/features/cart/components/FormatPicker/FormatPicker';
import BookCover from '@/components/common/BookCover/BookCover';
import StarRating from '@/components/common/StarRating/StarRating';
import Pagination from '@/components/common/Pagination/Pagination';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import { trackClick, useImpressions } from '@/features/tracking';
import Button from '@/components/common/Button/Button';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import type { BookSummary } from '@/types/catalogue.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

const formatAuthors = (authors: string[]) =>
  authors.length <= 2 ? authors.join(', ') : `${authors.slice(0, 2).join(', ')} +${authors.length - 2}`;

/** My wishlist (inside <Protected>): the saved books newest first, with remove and add-to-cart. */
export default function Wishlist() {
  const user = useAppSelector(selectUser)!;
  const dispatch = useAppDispatch();
  const [page, setPage] = useState(1);
  const [pickerBook, setPickerBook] = useState<BookSummary | null>(null);
  const { data, isFetching, isLoading, error, refetch } = useGetWishlistQuery({ accountId: user.id, page: page - 1 });
  const [setWishlisted, { isLoading: removing }] = useSetWishlistedMutation();

  const remove = async (bookId: number, title: string) => {
    try {
      await setWishlisted({ bookId, wishlisted: false }).unwrap();
      // Removing the last book of a page leaves it empty: go back one page.
      if (data?.content.length === 1 && page > 1) setPage(page - 1);
      dispatch(showToast({ message: `Removed "${title}" from your wishlist` }));
    } catch {
      dispatch(showToast({ message: 'Could not update your wishlist', tone: 'warning' }));
    }
  };

  const impressions = useImpressions<BookSummary>({ surface: 'wishlist', bookId: (book) => book.id });

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/account'));

  const header = (
    <YStack gap={8} pb={16}>
      <Pressable onPress={goBack} accessibilityRole="button" hitSlop={8}>
        <XStack items="center" gap={4}>
          <ChevronLeft size={18} color={colors.charcoal60} />
          <Text fontSize={14} color="charcoal60">
            My account
          </Text>
        </XStack>
      </Pressable>
      <XStack items="baseline" gap={12}>
        <Text role="heading" style={{ fontFamily: serifFont }} fontSize={28} fontWeight="700" color="charcoal">
          My wishlist
        </Text>
        {data && data.totalElements > 0 && (
          <Text fontSize={14} color="charcoal60">
            {data.totalElements} {data.totalElements === 1 ? 'book' : 'books'}
          </Text>
        )}
      </XStack>
    </YStack>
  );

  const body = isLoading ? (
    <YStack gap={12}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={120} radius={12} />
      ))}
    </YStack>
  ) : error ? (
    <ErrorBanner message={error.message ?? 'Failed to load your wishlist'} onRetry={() => void refetch()} />
  ) : (
    <EmptyState
      icon={Heart}
      title="Your wishlist is empty"
      text="Press the heart on a book to save it here."
      action={<Button onPress={() => router.push('/catalogue')}>Browse books</Button>}
    />
  );
  const showList = !!data && data.content.length > 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.paper }}>
      <FlatList
        {...impressions}
        data={showList ? data.content : []}
        keyExtractor={(book) => String(book.id)}
        contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} tintColor={colors.accent} colors={[colors.accent]} />}
        ListHeaderComponent={header}
        ListEmptyComponent={body}
        ListFooterComponent={
          showList && data.totalPages > 1 ? (
            <View pt={8}>
              <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} />
            </View>
          ) : undefined
        }
        renderItem={({ item: book, index }) => (
          <WishlistRow
            book={book}
            index={index}
            removing={removing}
            onOpen={() => {
              trackClick(book.id, 'wishlist', index);
              router.push(`/books/${book.slug}` as never);
            }}
            onRemove={() => void remove(book.id, book.title)}
            onAdd={() => setPickerBook(book)}
          />
        )}
      />
      {pickerBook && <FormatPicker slug={pickerBook.slug} title={pickerBook.title} onClose={() => setPickerBook(null)} />}
    </SafeAreaView>
  );
}

function WishlistRow({
  book,
  index,
  removing,
  onOpen,
  onRemove,
  onAdd,
}: {
  book: BookSummary;
  index: number;
  removing: boolean;
  onOpen: () => void;
  onRemove: () => void;
  onAdd: () => void;
}) {
  const discountPercent =
    book.minSalePrice < book.minCoverPrice ? Math.round((1 - book.minSalePrice / book.minCoverPrice) * 100) : 0;
  const pop = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View entering={index < 10 ? FadeInDown.duration(220).delay(index * 30) : undefined}>
      <XStack gap={12} rounded={12} bg="white" p={12} borderWidth={1} borderColor="charcoal10">
        <Pressable onPress={onOpen} accessibilityRole="link" accessibilityLabel={book.title}>
          <BookCover src={book.coverImageUrl} title={book.title} iconSize={22} style={{ width: 80, borderRadius: 6 }} />
        </Pressable>
        <YStack flex={1} gap={4}>
          <XStack items="flex-start" gap={8}>
            <Text onPress={onOpen} numberOfLines={2} flex={1} style={{ fontFamily: serifFont }} lineHeight={1.25} fontWeight="700" color="charcoal" text="left">
              {book.title}
            </Text>
            <Pressable
              onPress={() => {
                pop.set(withSequence(withSpring(1.3, { damping: 6, stiffness: 300 }), withSpring(1, { damping: 8 })));
                onRemove();
              }}
              disabled={removing}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${book.title} from wishlist`}
              hitSlop={10}
              style={{ opacity: removing ? 0.6 : 1 }}
            >
              <Animated.View style={popStyle}>
                <Heart size={20} color={colors.accent} fill={colors.accent} />
              </Animated.View>
            </Pressable>
          </XStack>
          <Text numberOfLines={1} fontSize={13} color="charcoal60" text="left">
            {formatAuthors(book.authors)}
          </Text>
          {book.reviewCount > 0 && <StarRating rating={book.avgRating} reviewCount={book.reviewCount} />}
          <XStack flexWrap="wrap" items="baseline" columnGap={8}>
            <Text fontWeight="700" color="accent">
              {book.hasPriceRange && (
                <Text fontSize={12} fontWeight="400" color="charcoal60">
                  From{' '}
                </Text>
              )}
              {formatCurrency(book.minSalePrice)}
            </Text>
            {discountPercent > 0 && (
              <Text fontSize={12} color="charcoal50" textDecorationLine="line-through">
                {formatCurrency(book.minCoverPrice)}
              </Text>
            )}
          </XStack>
          <Button
            size="sm"
            disabled={!book.inStock}
            onPress={onAdd}
            icon={<ShoppingCart size={15} color={colors.paper} />}
            style={{ marginTop: 4, backgroundColor: colors.forest, borderColor: colors.forest }}
          >
            {book.inStock ? 'Add to cart' : 'Out of stock'}
          </Button>
        </YStack>
      </XStack>
    </Animated.View>
  );
}
