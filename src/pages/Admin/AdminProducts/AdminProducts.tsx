import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, YStack, XStack } from 'tamagui';
import { router } from 'expo-router';
import { BookOpen, Eye, EyeOff, Plus } from 'lucide-react-native';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { ADMIN_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';
import BookCover from '@/components/common/BookCover/BookCover';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import {
  useDeleteBookMutation,
  useGetAdminBooksQuery,
  useGetAdminLookupsQuery,
  useSetBookStatusMutation,
} from '@/features/admin/services/adminApi';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { BOOK_STATUS, USAGE_OPTIONS } from '@/features/admin/adminLabels';
import { adminError } from '@/features/admin/adminErrors';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import ListControls, {
  FilterSelect,
  MultiSelect,
  ResultCount,
} from '@/features/admin/components/ListControls/ListControls';
import { joinList, splitList } from '@/features/admin/sorting';
import { AdminCard, AdminPageHeader, DeleteButton, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { colors } from '@/styles/colors';
import type { FormatType } from '@/types/catalogue.types';
import type { AdminBookRow, BookStatus, Usage } from '@/types/admin.types';

const DEFAULTS = { q: '', categoryIds: '', status: '', format: '', usage: '', sort: '' };

const SORT_OPTIONS = [
  { key: 'title', label: 'Title' },
  { key: 'category', label: 'Category' },
  { key: 'price', label: 'Price' },
  { key: 'stock', label: 'Stock' },
  { key: 'orders', label: 'Orders' },
  { key: 'status', label: 'Status' },
];

const priceRange = (b: AdminBookRow) =>
  b.minPrice === null
    ? '—'
    : b.minPrice === b.maxPrice
      ? formatCurrency(b.minPrice)
      : `${formatCurrency(b.minPrice)} – ${formatCurrency(b.maxPrice!)}`;

/** Every book (any status), searchable by title, SKU, ISBN or author, filtered and paged on the server. */
export default function AdminProducts() {
  const dispatch = useAppDispatch();
  const { values, page, update } = useListParams(DEFAULTS);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminBooksQuery(
    {
    q: values.q,
    categoryIds: splitList(values.categoryIds).map(Number),
    status: splitList(values.status) as BookStatus[],
    format: splitList(values.format) as FormatType[],
    usage: values.usage as Usage,
    sort: values.sort,
    page: page - 1,
    },
    usePolling(ADMIN_POLL_MS),
  );
  const { data: lookups } = useGetAdminLookupsQuery();
  const [setStatus] = useSetBookStatusMutation();
  const [deleteBook] = useDeleteBookMutation();
  const confirm = useConfirm();

  // Top-level categories, each followed by its sub-categories.
  const categories = lookups?.categories ?? [];
  const categoryOptions = categories
    .filter((c) => c.parentId === null)
    .flatMap((root) => [
      { value: String(root.id), label: root.name },
      ...categories
        .filter((c) => c.parentId === root.id)
        .map((c) => ({ value: String(c.id), label: c.name, depth: 1 })),
    ]);

  const toggleHidden = async (b: AdminBookRow) => {
    const status: BookStatus = b.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE';
    try {
      await setStatus({ id: b.id, status }).unwrap();
      dispatch(
        showToast({
          message: status === 'HIDDEN' ? `"${b.title}" is hidden from the store.` : `"${b.title}" is shown again.`,
        }),
      );
    } catch (caught) {
      dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
    }
  };

  const askDelete = (b: AdminBookRow) =>
    confirm.ask({
      title: 'Delete book?',
      message: `"${b.title}" and all its editions will be deleted. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      run: async () => {
        try {
          await deleteBook(b.id).unwrap();
          dispatch(showToast({ message: `"${b.title}" was deleted.` }));
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  const filterCount =
    (values.categoryIds ? 1 : 0) + (values.status ? 1 : 0) + (values.format ? 1 : 0) + (values.usage ? 1 : 0);

  const renderItem = (b: AdminBookRow, index: number) => (
    <Animated.View entering={index < 10 ? FadeInDown.duration(220) : undefined}>
      <AdminCard onPress={() => router.push(`/admin/products/${b.id}`)} style={{ alignItems: 'flex-start' }}>
        <XStack gap={12}>
          <BookCover src={b.coverImageUrl} title={b.title} iconSize={14} style={{ width: 52, borderRadius: 4 }} />
          <YStack flex={1} gap={4}>
            <Text numberOfLines={2} fontSize={15} fontWeight="700" color="charcoal" text="left">
              {b.title}
            </Text>
            <Text numberOfLines={1} fontSize={12} color="charcoal60" text="left">
              {b.authors ?? 'No author'} · {b.categoryName}
            </Text>
            <XStack flexWrap="wrap" gap={4}>
              {b.formats.length === 0 ? (
                <Text fontSize={12} color="amber500">
                  No edition
                </Text>
              ) : (
                b.formats.map((f) => (
                  <Text key={f} fontSize={11} color="charcoal70" bg="charcoal10" rounded={4} px={6} py={1}>
                    {FORMAT_LABELS[f]}
                  </Text>
                ))
              )}
            </XStack>
            <XStack flexWrap="wrap" items="center" gap={10}>
              <Text fontSize={13} fontWeight="600" color="charcoal">
                {priceRange(b)}
              </Text>
              {b.stock !== null && (
                <Text fontSize={12} fontWeight={b.stock <= 0 ? '700' : '400'} color={b.stock <= 0 ? 'red600' : 'charcoal60'}>
                  Stock {b.stock}
                </Text>
              )}
              <Text fontSize={12} color="charcoal60">
                {b.orderCount} orders
              </Text>
              <StatusBadge {...BOOK_STATUS[b.status]} />
            </XStack>
            <XStack items="center" gap={8} mt={2}>
              <PressableScale
                onPress={() => void toggleHidden(b)}
                accessibilityRole="button"
                accessibilityLabel={b.status === 'ACTIVE' ? `Hide ${b.title}` : `Show ${b.title}`}
                hitSlop={8}
                style={{ padding: 6 }}
              >
                {b.status === 'ACTIVE' ? (
                  <EyeOff size={18} color={colors.charcoal60} />
                ) : (
                  <Eye size={18} color={colors.charcoal60} />
                )}
              </PressableScale>
              <DeleteButton
                compact
                deletable={b.deletable}
                reasons={b.blockedReasons}
                label={`Delete ${b.title}`}
                onDelete={() => askDelete(b)}
              />
            </XStack>
            {!b.deletable && b.blockedReasons.length > 0 && (
              <Text fontSize={11} color="charcoal50" text="left">
                Cannot delete: {b.blockedReasons.join('; ')}.
              </Text>
            )}
          </YStack>
        </XStack>
      </AdminCard>
    </Animated.View>
  );

  return (
    <>
      <AdminList
        data={data?.content}
        renderItem={renderItem}
        keyExtractor={(b) => b.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        error={error && data === undefined ? toQueryError(error as QueryError)?.message : null}
        onRetry={() => void refetch()}
        onRefresh={() => refetch()}
        skeletonHeight={120}
        empty={{ title: 'No book matches these filters.', icon: BookOpen }}
        page={page}
        totalPages={data?.totalPages}
        onPageChange={(p) => update({ page: p })}
        fab={{
          label: 'Add book',
          onPress: () => router.push('/admin/products/new'),
          icon: <Plus size={18} color={colors.white} />,
        }}
        header={
          <YStack gap={12}>
            <StaleBanner show={isError && data !== undefined} onRetry={() => void refetch()} />
            <AdminPageHeader
              description="Books and their editions. A book that was ever ordered cannot be deleted: hide it instead."
            />
            <ListControls
              search={{
                value: values.q,
                onChange: (q) => update({ q }),
                placeholder: 'Title, SKU, ISBN or author',
                label: 'Search products',
              }}
              sort={{ options: SORT_OPTIONS, value: values.sort, onChange: (sort) => update({ sort }) }}
              filterCount={filterCount}
              onClear={() => update(DEFAULTS)}
              filters={
                <>
                  <MultiSelect
                    label="Category"
                    values={splitList(values.categoryIds)}
                    onChange={(ids) => update({ categoryIds: joinList(ids) })}
                    options={categoryOptions}
                    hint="A top-level category includes its sub-categories."
                  />
                  <MultiSelect
                    label="Status"
                    values={splitList(values.status)}
                    onChange={(v) => update({ status: joinList(v) })}
                    options={(Object.keys(BOOK_STATUS) as BookStatus[]).map((s) => ({
                      value: s,
                      label: BOOK_STATUS[s].label,
                    }))}
                  />
                  <MultiSelect
                    label="Format"
                    values={splitList(values.format)}
                    onChange={(v) => update({ format: joinList(v) })}
                    options={(Object.keys(FORMAT_LABELS) as FormatType[]).map((f) => ({
                      value: f,
                      label: FORMAT_LABELS[f],
                    }))}
                  />
                  <FilterSelect
                    label="Delete"
                    value={values.usage}
                    onChange={(usage) => update({ usage })}
                    options={USAGE_OPTIONS}
                  />
                </>
              }
            />
            {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="books" />}
          </YStack>
        }
      />
      {confirm.dialog}
    </>
  );
}
