import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ExternalLink, Pencil, Plus } from 'lucide-react';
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
import { AdminPageHeader, Badge, DeleteButton, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import { buttonClass } from '@/features/admin/adminStyles';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import type { AdminBookDetail, AdminVariant, BookStatus, VariantInput } from '@/types/admin.types';

const back = (
  <Link to="/admin/products" className="mb-2 inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-accent">
    <ArrowLeft size={16} /> Products
  </Link>
);

/** /admin/products/new and /admin/products/:id: the book, its editions, price history, delete / hide. */
export default function AdminProductEdit() {
  const { id } = useParams();
  const isNew = id === undefined;
  const bookId = Number(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: lookups } = useGetAdminLookupsQuery();
  const { data: book, isLoading, error } = useGetAdminBookQuery(bookId, { skip: isNew });
  const [createBook, { isLoading: creating }] = useCreateBookMutation();
  const [updateBook, { isLoading: updating }] = useUpdateBookMutation();

  useEffect(() => {
    document.title = `${isNew ? 'New book' : (book?.title ?? 'Book')} · Admin`;
  }, [isNew, book?.title]);

  if (!lookups || (!isNew && isLoading)) {
    return (
      <>
        {back}
        <div className="mt-2 h-8 w-64 animate-pulse rounded bg-charcoal/10" />
        <div className="mt-5 h-96 animate-pulse rounded-lg bg-charcoal/10" />
      </>
    );
  }
  if (!isNew && (error || !book)) {
    return (
      <>
        {back}
        <p className="mt-4 rounded-lg bg-white p-8 text-center ring-1 ring-charcoal/10">
          {error && 'status' in error && error.status === 404
            ? 'This book does not exist.'
            : 'Could not load the book.'}
        </p>
      </>
    );
  }

  if (isNew) {
    return (
      <>
        <AdminPageHeader
          back={back}
          title="New book"
          description="Enter the book's details first; then add its editions (paperback, e-book…)."
        />
        <BookForm
          book={null}
          lookups={lookups}
          saving={creating}
          save={async (input) => {
            const created = await createBook(input).unwrap();
            dispatch(showToast({ message: `"${created.title}" was created. Now add its editions.` }));
            navigate(`/admin/products/${created.id}`, { replace: true });
          }}
        />
      </>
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
  const navigate = useNavigate();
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
      message: (
        <>
          Edition <strong>{v.sku}</strong> ({FORMAT_LABELS[v.formatType]}) will be deleted with its price history.
        </>
      ),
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
      message: (
        <>
          <strong>{book.title}</strong>, its {book.variants.length} edition(s) and their price history will be deleted.
          This cannot be undone.
        </>
      ),
      confirmLabel: 'Delete book',
      danger: true,
      run: async () => {
        try {
          await deleteBook(book.id).unwrap();
          dispatch(showToast({ message: `"${book.title}" was deleted.` }));
          navigate('/admin/products', { replace: true });
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  // A free SKU suggestion for a new edition: the book's SKU stem plus the format code.
  const stem = book.variants[0]?.sku.replace(/-(PB|HC|EB|AB)$/, '') ?? `BK${book.id}`;

  return (
    <>
      <AdminPageHeader
        back={back}
        title={book.title}
        description={
          <>
            Added {formatDateTime(book.createdAt)} · updated {formatDateTime(book.updatedAt)} · in {book.orderCount}{' '}
            {book.orderCount === 1 ? 'order' : 'orders'}
          </>
        }
        actions={
          book.status === 'ACTIVE' &&
          book.variants.some((v) => v.status === 'ACTIVE') && (
            <a href={`/books/${book.slug}`} target="_blank" rel="noreferrer" className={buttonClass.secondary}>
              <ExternalLink size={16} /> View in store
            </a>
          )
        }
      />
      {book.warnings.length > 0 && (
        <ul className="mb-4 space-y-1 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          {book.warnings.map((w) => (
            <li key={w} className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {w}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-5">
        <BookForm key={book.updatedAt} book={book} lookups={lookups!} saving={saving} save={save} />

        <Panel
          title={`Editions (${book.variants.length})`}
          actions={
            <button type="button" onClick={() => setEditing('new')} className={buttonClass.primary}>
              <Plus size={16} /> Add edition
            </button>
          }
        >
          {book.variants.length === 0 ? (
            <p className="text-sm text-charcoal/60">No edition yet: the book cannot be sold until it has one.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">Editions</caption>
                <thead className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/60">
                  <tr>
                    <th className="py-2 pr-3">Format</th>
                    <th className="py-2 pr-3">SKU / ISBN</th>
                    <th className="py-2 pr-3">Publisher</th>
                    <th className="py-2 pr-3 text-right">Cover</th>
                    <th className="py-2 pr-3 text-right">Sale</th>
                    <th className="py-2 pr-3 text-right">Stock</th>
                    <th className="py-2 pr-3 text-right">Orders</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/10">
                  {book.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 pr-3 font-semibold">{FORMAT_LABELS[v.formatType]}</td>
                      <td className="py-2.5 pr-3">
                        <code className="text-xs">{v.sku}</code>
                        {v.isbn && <span className="block text-xs text-charcoal/50">{v.isbn}</span>}
                      </td>
                      <td className="py-2.5 pr-3 text-charcoal/70">{v.publisherName ?? '—'}</td>
                      <td className="py-2.5 pr-3 text-right text-charcoal/60">{formatCurrency(v.coverPrice)}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold">{formatCurrency(v.salePrice)}</td>
                      <td className="py-2.5 pr-3 text-right">
                        {v.available === null ? (
                          <span className="text-xs text-charcoal/50">{v.digital?.fileFormat ?? 'Digital'}</span>
                        ) : (
                          <span
                            title={`${v.stock} on hand, ${v.reserved} reserved`}
                            className={
                              v.available <= (v.minStockThreshold ?? 0) ? 'font-semibold text-red-600' : undefined
                            }
                          >
                            {v.available}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-right">{v.orderCount}</td>
                      <td className="py-2.5 pr-3">
                        <Badge label={BOOK_STATUS[v.status].label} className={BOOK_STATUS[v.status].badge} />
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(v)}
                            aria-label={`Edit edition ${v.sku}`}
                            className={buttonClass.icon}
                          >
                            <Pencil size={16} />
                          </button>
                          <DeleteButton
                            compact
                            deletable={v.deletable}
                            reasons={v.blockedReasons}
                            label={`Delete edition ${v.sku}`}
                            onDelete={() => askDeleteVariant(v)}
                          />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-charcoal/50">
            Stock is shown as available (on hand minus reserved for orders). It changes through goods receipts.
          </p>
        </Panel>

        <Panel title="Price history">
          {book.priceHistory.length === 0 ? (
            <p className="text-sm text-charcoal/60">No price change yet.</p>
          ) : (
            <ul className="divide-y divide-charcoal/10 text-sm">
              {book.priceHistory.map((h, i) => (
                <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                  <span>
                    <code className="text-xs">{h.sku}</code> ·{' '}
                    {h.priceType === 'SALE_PRICE' ? 'Sale price' : 'Cover price'}{' '}
                    <span className="text-charcoal/50 line-through">{formatCurrency(h.oldPrice)}</span> →{' '}
                    <strong>{formatCurrency(h.newPrice)}</strong>
                    {h.reason && <span className="text-charcoal/60"> · {h.reason}</span>}
                  </span>
                  <span className="text-xs text-charcoal/50">
                    {formatDateTime(h.changedAt)}
                    {h.changedBy && ` · ${h.changedBy}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Visibility and deletion" className="ring-red-200">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-semibold">
                Status: <Badge label={BOOK_STATUS[book.status].label} className={BOOK_STATUS[book.status].badge} />
              </p>
              <p className="mt-1 text-xs text-charcoal/60">
                Hidden and discontinued books stay in past orders but are not shown in the store.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(Object.keys(BOOK_STATUS) as BookStatus[])
                  .filter((s) => s !== book.status)
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={statusSaving}
                      onClick={() => void changeStatus(s)}
                      className={buttonClass.secondary}
                    >
                      {s === 'ACTIVE' ? 'Show in store' : s === 'HIDDEN' ? 'Hide' : 'Discontinue'}
                    </button>
                  ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs text-charcoal/60">
                Only a book that was never ordered (and has no stock or library history) can be deleted.
              </p>
              <DeleteButton
                deletable={book.deletable}
                reasons={book.blockedReasons}
                label="Delete book"
                onDelete={askDeleteBook}
              />
            </div>
          </div>
        </Panel>
      </div>

      <VariantDialog
        open={editing !== null}
        variant={editing === 'new' ? null : editing}
        suggestedSku={`${stem}-`}
        lookups={lookups!}
        onClose={() => setEditing(null)}
        save={saveVariant}
      />
      {confirm.dialog}
    </>
  );
}
