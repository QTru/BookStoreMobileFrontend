import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, ExternalLink, Pencil, Plus } from 'lucide-react-native';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDateTime } from '@/features/orders/orderLabels';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import {
  useAddVariantMutation,
  useCreateBookMutation,
  useDeleteBookMutation,
  useDeleteVariantMutation,
  useGetAdminBookQuery,
  useGetAdminLookupsQuery,
  useSetBookStatusMutation,
  useUpdateBookMutation,
  useUpdateVariantMutation,
} from '@/features/admin/services/adminApi';
import { BOOK_STATUS } from '@/features/admin/adminLabels';
import { adminError } from '@/features/admin/adminErrors';
import BookForm from '@/features/admin/components/BookForm/BookForm';
import VariantDialog from '@/features/admin/components/VariantDialog/VariantDialog';
import {
  AdminPageHeader,
  AdminScreen,
  DeleteButton,
  Panel,
  StatusBadge,
} from '@/features/admin/components/AdminUi/AdminUi';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { colors } from '@/styles/colors';
import type { AdminBookDetail, AdminVariant, BookStatus, VariantInput } from '@/types/admin.types';

/** /admin/products/new and /admin/products/[id]: the book, its editions, price history, delete / hide. */
export default function AdminProductEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isNew = id === undefined;
  const bookId = Number(id);
  const dispatch = useAppDispatch();
  const { data: lookups } = useGetAdminLookupsQuery();
  const { data: book, isLoading, error, refetch } = useGetAdminBookQuery(bookId, { skip: isNew });
  const [createBook, { isLoading: creating }] = useCreateBookMutation();
  const [updateBook, { isLoading: updating }] = useUpdateBookMutation();

  const title = isNew ? 'New book' : (book?.title ?? 'Book');

  if (!lookups || (!isNew && isLoading)) {
    return (
      <AdminScreen>
        <Stack.Screen options={{ title }} />
        <Skeleton height={32} width={240} />
        <Skeleton height={360} radius={12} />
      </AdminScreen>
    );
  }
  if (!isNew && (error || !book)) {
    return (
      <AdminScreen>
        <Stack.Screen options={{ title }} />
        <ErrorBanner
          message={
            error && 'status' in error && error.status === 404 ? 'This book does not exist.' : 'Could not load the book.'
          }
          onRetry={() => void refetch()}
        />
      </AdminScreen>
    );
  }

  if (isNew) {
    return (
      <AdminScreen>
        <Stack.Screen options={{ title }} />
        <AdminPageHeader description="Enter the book's details first; then add its editions (paperback, e-book…)." />
        <BookForm
          book={null}
          lookups={lookups}
          saving={creating}
          save={async (input) => {
            const created = await createBook(input).unwrap();
            dispatch(showToast({ message: `"${created.title}" was created. Now add its editions.` }));
            router.replace(`/admin/products/${created.id}`);
          }}
        />
      </AdminScreen>
    );
  }

  return (
    <ExistingBook
      book={book!}
      save={async (input) => {
        await updateBook({ id: bookId, ...input }).unwrap();
        dispatch(showToast({ message: 'Book details saved.' }));
      }}
      saving={updating}
    />
  );
}

function ExistingBook({
  book,
  save,
  saving,
}: {
  book: AdminBookDetail;
  save: Parameters<typeof BookForm>[0]['save'];
  saving: boolean;
}) {
  const dispatch = useAppDispatch();
  const { data: lookups } = useGetAdminLookupsQuery();
  const [addVariant] = useAddVariantMutation();
  const [updateVariant] = useUpdateVariantMutation();
  const [deleteVariant] = useDeleteVariantMutation();
  const [setStatus, { isLoading: statusSaving }] = useSetBookStatusMutation();
  const [deleteBook] = useDeleteBookMutation();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AdminVariant | 'new' | null>(null);

  const changeStatus = async (status: BookStatus) => {
    try {
      await setStatus({ id: book.id, status }).unwrap();
      dispatch(showToast({ message: `Status set to ${BOOK_STATUS[status].label.toLowerCase()}.` }));
    } catch (caught) {
      dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
    }
  };

  const saveVariant = async (input: VariantInput) => {
    if (editing === 'new') await addVariant({ bookId: book.id, ...input }).unwrap();
    else if (editing) await updateVariant({ id: editing.id, ...input }).unwrap();
    dispatch(showToast({ message: editing === 'new' ? `Edition ${input.sku} was added.` : 'Edition saved.' }));
  };

  const askDeleteVariant = (v: AdminVariant) =>
    confirm.ask({
      title: 'Delete edition?',
      message: `Edition ${v.sku} (${FORMAT_LABELS[v.formatType]}) will be deleted with its price history.`,
      confirmLabel: 'Delete',
      danger: true,
      run: async () => {
        try {
          await deleteVariant(v.id).unwrap();
          dispatch(showToast({ message: `Edition ${v.sku} was deleted.` }));
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  const askDeleteBook = () =>
    confirm.ask({
      title: 'Delete book?',
      message: `"${book.title}", its ${book.variants.length} edition(s) and their price history will be deleted. This cannot be undone.`,
      confirmLabel: 'Delete book',
      danger: true,
      run: async () => {
        try {
          await deleteBook(book.id).unwrap();
          dispatch(showToast({ message: `"${book.title}" was deleted.` }));
          router.replace('/admin/products');
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  // A free SKU suggestion for a new edition: the book's SKU stem plus the format code.
  const stem = book.variants[0]?.sku.replace(/-(PB|HC|EB|AB)$/, '') ?? `BK${book.id}`;

  return (
    <AdminScreen>
      <Stack.Screen options={{ title: book.title }} />
      <AdminPageHeader
        title={book.title}
        description={`Added ${formatDateTime(book.createdAt)} · updated ${formatDateTime(book.updatedAt)} · in ${book.orderCount} ${
          book.orderCount === 1 ? 'order' : 'orders'
        }`}
        actions={
          book.status === 'ACTIVE' && book.variants.some((v) => v.status === 'ACTIVE') ? (
            <Button
              variant="outline"
              size="sm"
              icon={<ExternalLink size={14} color={colors.charcoal} />}
              onPress={() => router.push(`/books/${book.slug}`)}
            >
              View in store
            </Button>
          ) : undefined
        }
      />
      {book.warnings.length > 0 && (
        <View style={{ gap: 6, borderRadius: 8, backgroundColor: colors.amber400 + '33', padding: 12 }}>
          {book.warnings.map((w) => (
            <View key={w} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <AlertTriangle size={16} color={colors.amber500} style={{ marginTop: 1 }} />
              <Text style={{ flex: 1, fontSize: 13, color: colors.charcoal }}>{w}</Text>
            </View>
          ))}
        </View>
      )}

      <BookForm key={book.updatedAt} book={book} lookups={lookups!} saving={saving} save={save} />

      <Panel
        title={`Editions (${book.variants.length})`}
        actions={
          <Button
            size="sm"
            icon={<Plus size={14} color={colors.white} />}
            onPress={() => setEditing('new')}
          >
            Add edition
          </Button>
        }
      >
        {book.variants.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.charcoal60 }}>
            No edition yet: the book cannot be sold until it has one.
          </Text>
        ) : (
          <View style={{ gap: 10 }}>
            {book.variants.map((v) => (
              <View
                key={v.id}
                style={{ gap: 4, borderRadius: 10, borderWidth: 1, borderColor: colors.charcoal10, padding: 12 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: colors.charcoal }}>
                    {FORMAT_LABELS[v.formatType]}
                  </Text>
                  <StatusBadge {...BOOK_STATUS[v.status]} />
                  <Pressable
                    onPress={() => setEditing(v)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit edition ${v.sku}`}
                    hitSlop={8}
                    style={{ padding: 6 }}
                  >
                    <Pencil size={18} color={colors.charcoal60} />
                  </Pressable>
                  <DeleteButton
                    compact
                    deletable={v.deletable}
                    reasons={v.blockedReasons}
                    label={`Delete edition ${v.sku}`}
                    onDelete={() => askDeleteVariant(v)}
                  />
                </View>
                <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                  {v.sku}
                  {v.isbn ? ` · ${v.isbn}` : ''}
                  {v.publisherName ? ` · ${v.publisherName}` : ''}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.charcoal }}>
                    {formatCurrency(v.salePrice)}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.charcoal60, textDecorationLine: 'line-through' }}>
                    {formatCurrency(v.coverPrice)}
                  </Text>
                  {v.available === null ? (
                    <Text style={{ fontSize: 12, color: colors.charcoal50 }}>{v.digital?.fileFormat ?? 'Digital'}</Text>
                  ) : (
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: v.available <= (v.minStockThreshold ?? 0) ? '700' : '400',
                        color: v.available <= (v.minStockThreshold ?? 0) ? colors.red600 : colors.charcoal60,
                      }}
                    >
                      Stock {v.available} ({v.stock} on hand, {v.reserved} reserved)
                    </Text>
                  )}
                  <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{v.orderCount} orders</Text>
                </View>
                {!v.deletable && v.blockedReasons.length > 0 && (
                  <Text style={{ fontSize: 11, color: colors.charcoal50 }}>
                    Cannot delete: {v.blockedReasons.join('; ')}.
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}
        <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
          Stock is shown as available (on hand minus reserved for orders). It changes through goods receipts.
        </Text>
      </Panel>

      <Panel title="Price history">
        {book.priceHistory.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.charcoal60 }}>No price change yet.</Text>
        ) : (
          <View>
            {book.priceHistory.map((h, i) => (
              <View
                key={i}
                style={{
                  gap: 2,
                  paddingVertical: 8,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.charcoal10,
                }}
              >
                <Text style={{ fontSize: 13, color: colors.charcoal }}>
                  {h.sku} · {h.priceType === 'SALE_PRICE' ? 'Sale price' : 'Cover price'}{' '}
                  <Text style={{ color: colors.charcoal50, textDecorationLine: 'line-through' }}>
                    {formatCurrency(h.oldPrice)}
                  </Text>{' '}
                  → <Text style={{ fontWeight: '700' }}>{formatCurrency(h.newPrice)}</Text>
                  {h.reason ? <Text style={{ color: colors.charcoal60 }}> · {h.reason}</Text> : null}
                </Text>
                <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
                  {formatDateTime(h.changedAt)}
                  {h.changedBy ? ` · ${h.changedBy}` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Panel>

      <Panel title="Visibility and deletion" style={{ borderColor: colors.red400 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>Status:</Text>
          <StatusBadge {...BOOK_STATUS[book.status]} />
        </View>
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          Hidden and discontinued books stay in past orders but are not shown in the store.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(Object.keys(BOOK_STATUS) as BookStatus[])
            .filter((s) => s !== book.status)
            .map((s) => (
              <Button key={s} variant="outline" size="sm" disabled={statusSaving} onPress={() => void changeStatus(s)}>
                {s === 'ACTIVE' ? 'Show in store' : s === 'HIDDEN' ? 'Hide' : 'Discontinue'}
              </Button>
            ))}
        </View>
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          Only a book that was never ordered (and has no stock or library history) can be deleted.
        </Text>
        <DeleteButton
          deletable={book.deletable}
          reasons={book.blockedReasons}
          label="Delete book"
          onDelete={askDeleteBook}
        />
      </Panel>

      <VariantDialog
        open={editing !== null}
        variant={editing === 'new' ? null : editing}
        suggestedSku={`${stem}-`}
        lookups={lookups!}
        onClose={() => setEditing(null)}
        save={saveVariant}
      />
      {confirm.dialog}
    </AdminScreen>
  );
}
