import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BookOpen, Eye, EyeOff, Plus } from 'lucide-react-native';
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
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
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
  const { data, isLoading, isFetching, error, refetch } = useGetAdminBooksQuery({
    q: values.q,
    categoryIds: splitList(values.categoryIds).map(Number),
    status: splitList(values.status) as BookStatus[],
    format: splitList(values.format) as FormatType[],
    usage: values.usage as Usage,
    sort: values.sort,
    page: page - 1,
  });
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

  const renderItem = (b: AdminBookRow) => (
    <AdminCard onPress={() => router.push(`/admin/products/${b.id}`)} style={{ alignItems: 'flex-start' }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <BookCover src={b.coverImageUrl} title={b.title} iconSize={14} style={{ width: 52, borderRadius: 4 }} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={{ fontSize: 15, fontWeight: '700', color: colors.charcoal }}>
            {b.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: colors.charcoal60 }}>
            {b.authors ?? 'No author'} · {b.categoryName}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {b.formats.length === 0 ? (
              <Text style={{ fontSize: 12, color: colors.amber500 }}>No edition</Text>
            ) : (
              b.formats.map((f) => (
                <Text
                  key={f}
                  style={{
                    fontSize: 11,
                    color: colors.charcoal70,
                    backgroundColor: colors.charcoal10,
                    borderRadius: 4,
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                  }}
                >
                  {FORMAT_LABELS[f]}
                </Text>
              ))
            )}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.charcoal }}>{priceRange(b)}</Text>
            {b.stock !== null && (
              <Text style={{ fontSize: 12, fontWeight: b.stock <= 0 ? '700' : '400', color: b.stock <= 0 ? colors.red600 : colors.charcoal60 }}>
                Stock {b.stock}
              </Text>
            )}
            <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{b.orderCount} orders</Text>
            <StatusBadge {...BOOK_STATUS[b.status]} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <Pressable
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
            </Pressable>
            <DeleteButton
              compact
              deletable={b.deletable}
              reasons={b.blockedReasons}
              label={`Delete ${b.title}`}
              onDelete={() => askDelete(b)}
            />
          </View>
          {!b.deletable && b.blockedReasons.length > 0 && (
            <Text style={{ fontSize: 11, color: colors.charcoal50 }}>Cannot delete: {b.blockedReasons.join('; ')}.</Text>
          )}
        </View>
      </View>
    </AdminCard>
  );

  return (
    <>
      <AdminList
        data={data?.content}
        renderItem={renderItem}
        keyExtractor={(b) => b.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        error={error ? toQueryError(error as QueryError)?.message : null}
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
          <View style={{ gap: 12 }}>
            <AdminPageHeader
              description="Books and their editions. A book that was ever ordered cannot be deleted: hide it instead."
              actions={
                <ExportButton
                  url="/api/admin/books/excel"
                  fileName="products.xlsx"
                  disabled={data?.totalElements === 0}
                  params={{
                    q: values.q,
                    categoryIds: splitList(values.categoryIds).map(Number),
                    status: splitList(values.status),
                    format: splitList(values.format),
                    usage: values.usage,
                    sort: values.sort,
                  }}
                />
              }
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
          </View>
        }
      />
      {confirm.dialog}
    </>
  );
}
