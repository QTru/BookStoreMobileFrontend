import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Text, View, YStack } from 'tamagui';
import { Inbox, Plus, type LucideIcon } from 'lucide-react-native';
import Screen from '@/components/common/Screen/Screen';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import Pagination from '@/components/common/Pagination/Pagination';
import { ADMIN_EDGES } from '@/features/admin/components/AdminUi/AdminUi';
import { colors } from '@/styles/colors';

export interface AdminListProps<T> {
  /** Rows of the current page (undefined while the first load runs). */
  data: T[] | undefined;
  /** One card per row, e.g. `(book) => <BookCard book={book} />`. Cards should be self-contained (own border/background). */
  renderItem: (item: T, index: number) => ReactElement;
  keyExtractor: (item: T) => string | number;
  /** First load (no data yet): shows skeleton cards. */
  loading?: boolean;
  /** Background refetch (page change, filter change): the list is dimmed but stays readable. */
  fetching?: boolean;
  /** Error message of the request; shown as a banner (with "Try again" when `onRetry` is given). */
  error?: string | null;
  onRetry?: () => void;
  /** Pull-to-refresh. May return a promise (the spinner stays until it settles). */
  onRefresh?: () => unknown;
  /** Above the rows, scrolls with them: ListControls, StatusChips, a page header... */
  header?: ReactNode;
  /** Shown when there are no rows (after loading). */
  empty?: { title: string; text?: string; icon?: LucideIcon; action?: ReactNode };
  /** Pagination footer (the admin API is page-numbered): 1-based page, total pages, page change. Omit for no footer. */
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  /** Floating "add" button, e.g. `{ label: 'New book', onPress: () => router.push('/admin/products/new') }`. */
  fab?: { label: string; onPress: () => void; icon?: ReactNode };
  /** Height of one skeleton card while loading (default 88). */
  skeletonHeight?: number;
}

/**
 * Replaces the web DataTable: a FlatList of cards with a header slot (ListControls), pull-to-refresh, skeleton /
 * empty / error states, a page-numbered footer (Pagination) and an optional floating add button. It is a full
 * screen (use it as the whole page content, instead of <AdminScreen>); it already keeps clear of the Stack header.
 * Scrolls back to the top when the page changes.
 */
export default function AdminList<T>({
  data,
  renderItem,
  keyExtractor,
  loading = false,
  fetching = false,
  error,
  onRetry,
  onRefresh,
  header,
  empty,
  page,
  totalPages,
  onPageChange,
  fab,
  skeletonHeight = 88,
}: AdminListProps<T>) {
  const listRef = useRef<FlatList<T>>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [page]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  };

  const rows = loading ? undefined : data;

  return (
    <Screen scroll={false} padded={false} edges={ADMIN_EDGES}>
      <FlatList
        ref={listRef}
        data={rows ?? []}
        keyExtractor={(item) => String(keyExtractor(item))}
        renderItem={({ item, index }) => renderItem(item, index)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: 16, paddingBottom: fab ? 96 : 24, gap: 10, flexGrow: 1 }}
        style={{ opacity: fetching && !loading ? 0.6 : 1 }}
        refreshControl={
          onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.accent} colors={[colors.accent]} /> : undefined
        }
        ListHeaderComponent={
          <YStack gap={10}>
            {header}
            {error ? <ErrorBanner message={error} onRetry={onRetry} /> : null}
          </YStack>
        }
        ListEmptyComponent={
          loading ? (
            <YStack gap={10}>
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} height={skeletonHeight} radius={12} />
              ))}
            </YStack>
          ) : error ? undefined : (
            <EmptyState icon={empty?.icon ?? Inbox} title={empty?.title ?? 'Nothing here'} text={empty?.text} action={empty?.action} />
          )
        }
        ListFooterComponent={
          page !== undefined && totalPages !== undefined && onPageChange && !loading ? (
            <View pt={8}>
              <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
            </View>
          ) : undefined
        }
      />
      {fab && (
        <Animated.View entering={ZoomIn.duration(220)} style={{ position: 'absolute', right: 16, bottom: 16 }}>
          <PressableScale
            onPress={fab.onPress}
            accessibilityRole="button"
            accessibilityLabel={fab.label}
            pressedScale={0.94}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 28,
              backgroundColor: colors.accent,
              paddingHorizontal: 18,
              paddingVertical: 14,
              elevation: 4,
              shadowColor: '#000',
              shadowOpacity: 0.2,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
            }}
          >
            {fab.icon ?? <Plus size={18} color={colors.white} />}
            <Text fontSize={14} fontWeight="700" color="white">
              {fab.label}
            </Text>
          </PressableScale>
        </Animated.View>
      )}
    </Screen>
  );
}
