import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Pencil, Plus } from 'lucide-react';
import BookCover from '@/components/common/BookCover/BookCover';
import Pagination from '@/components/common/Pagination/Pagination';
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
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import {
  FilterSelect,
  MultiSelect,
  ResultCount,
  SearchInput,
  Toolbar,
} from '@/features/admin/components/ListControls/ListControls';
import { joinList, parseSort, splitList, toggleSort, formatSort } from '@/features/admin/sorting';
import { AdminPageHeader, Badge, DeleteButton } from '@/features/admin/components/AdminUi/AdminUi';
import { buttonClass } from '@/features/admin/adminStyles';
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import type { FormatType } from '@/types/catalogue.types';
import type { AdminBookRow, BookStatus, Usage } from '@/types/admin.types';

const DEFAULTS = { q: '', categoryIds: '', status: '', format: '', usage: '', sort: '' };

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
  const { data, isLoading, isFetching } = useGetAdminBooksQuery({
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

  useEffect(() => {
    document.title = 'Products · Admin';
  }, []);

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
  const sort = parseSort(values.sort);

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
      message: (
        <>
          <strong>{b.title}</strong> and all its editions will be deleted. This cannot be undone.
        </>
      ),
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

  const columns: Column<AdminBookRow>[] = [
    {
      key: 'book',
      sortKey: 'title',
      header: 'Book',
      className: 'min-w-64',
      render: (b) => (
        <Link to={`/admin/products/${b.id}`} className="group flex items-center gap-3">
          <BookCover src={b.coverImageUrl} title={b.title} iconSize={14} className="w-10 shrink-0 rounded" />
          <span className="min-w-0">
            <span className="line-clamp-2 font-semibold group-hover:text-accent">{b.title}</span>
            <span className="block truncate text-xs text-charcoal/60">{b.authors ?? 'No author'}</span>
          </span>
        </Link>
      ),
    },
    {
      key: 'category',
      sortKey: 'category',
      header: 'Category',
      render: (b) => <span className="text-charcoal/70">{b.categoryName}</span>,
    },
    {
      key: 'formats',
      header: 'Formats',
      render: (b) =>
        b.formats.length === 0 ? (
          <span className="text-xs text-amber-700">No edition</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {b.formats.map((f) => (
              <span key={f} className="rounded bg-charcoal/5 px-1.5 py-0.5 text-[11px]">
                {FORMAT_LABELS[f]}
              </span>
            ))}
          </span>
        ),
    },
    { key: 'price', sortKey: 'price', header: 'Price', className: 'whitespace-nowrap text-right', render: priceRange },
    {
      key: 'stock',
      sortKey: 'stock',
      header: 'Stock',
      className: 'text-right',
      render: (b) =>
        b.stock === null ? (
          <span className="text-charcoal/30" title="Digital only">
            —
          </span>
        ) : (
          <span className={b.stock <= 0 ? 'font-semibold text-red-600' : ''}>{b.stock}</span>
        ),
    },
    { key: 'orders', sortKey: 'orders', header: 'Orders', className: 'text-right', render: (b) => b.orderCount },
    {
      key: 'status',
      sortKey: 'status',
      header: 'Status',
      render: (b) => <Badge label={BOOK_STATUS[b.status].label} className={BOOK_STATUS[b.status].badge} />,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-28 text-right',
      render: (b) => (
        <span className="inline-flex gap-1">
          <Link to={`/admin/products/${b.id}`} aria-label={`Edit ${b.title}`} className={buttonClass.icon}>
            <Pencil size={16} />
          </Link>
          <button
            type="button"
            onClick={() => void toggleHidden(b)}
            aria-label={b.status === 'ACTIVE' ? `Hide ${b.title}` : `Show ${b.title}`}
            title={b.status === 'ACTIVE' ? 'Hide from the store' : 'Show in the store'}
            className={buttonClass.icon}
          >
            {b.status === 'ACTIVE' ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          <DeleteButton
            compact
            deletable={b.deletable}
            reasons={b.blockedReasons}
            label={`Delete ${b.title}`}
            onDelete={() => askDelete(b)}
          />
        </span>
      ),
    },
  ];

  const filtered = Object.entries(values).some(([k, v]) => v !== DEFAULTS[k as keyof typeof DEFAULTS]);
  return (
    <>
      <AdminPageHeader
        title="Products"
        description="Books and their editions. A book that was ever ordered cannot be deleted: hide it instead."
        actions={
          <>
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
            <Link to="/admin/products/new" className={buttonClass.primary}>
              <Plus size={16} /> Add book
            </Link>
          </>
        }
      />
      <Toolbar active={filtered} onClear={() => update(DEFAULTS)}>
        <SearchInput
          value={values.q}
          onChange={(q) => update({ q })}
          placeholder="Title, SKU, ISBN or author"
          label="Search products"
        />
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
          options={(Object.keys(BOOK_STATUS) as BookStatus[]).map((s) => ({ value: s, label: BOOK_STATUS[s].label }))}
        />
        <MultiSelect
          label="Format"
          values={splitList(values.format)}
          onChange={(v) => update({ format: joinList(v) })}
          options={(Object.keys(FORMAT_LABELS) as FormatType[]).map((f) => ({ value: f, label: FORMAT_LABELS[f] }))}
        />
        <FilterSelect
          label="Delete"
          value={values.usage}
          onChange={(usage) => update({ usage })}
          options={USAGE_OPTIONS}
        />
      </Toolbar>
      {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="books" />}
      <DataTable
        caption="Products"
        columns={columns}
        rows={data?.content}
        rowKey={(b) => b.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        empty="No book matches these filters."
        sort={sort}
        onSort={(key) => update({ sort: formatSort(toggleSort(sort, key)) })}
      />
      {data && (
        <div className="mt-4">
          <Pagination page={page} totalPages={data.totalPages} onPageChange={(p) => update({ page: p })} />
        </div>
      )}
      {confirm.dialog}
    </>
  );
}
