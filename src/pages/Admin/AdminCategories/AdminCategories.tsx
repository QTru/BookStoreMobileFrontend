import { useEffect, useState, type SubmitEvent } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownRight, Pencil, Plus } from 'lucide-react';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetAdminCategoriesQuery,
  useGetAdminLookupsQuery,
  useUpdateCategoryMutation,
} from '@/features/admin/services/adminApi';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { USAGE_OPTIONS } from '@/features/admin/adminLabels';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { slugify } from '@/features/admin/adminValidation';
import { formatSort, parseSort, sortRows, toggleSort } from '@/features/admin/sorting';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import { FilterSelect, SearchInput, Toolbar } from '@/features/admin/components/ListControls/ListControls';
import { AdminPageHeader, DeleteButton } from '@/features/admin/components/AdminUi/AdminUi';
import { buttonClass } from '@/features/admin/adminStyles';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import type { AdminCategory, CategoryInput, Usage } from '@/types/admin.types';

const FIELDS = ['name', 'slug', 'parentId'] as const;
type Field = (typeof FIELDS)[number];

/** Categories as a two-level tree: top-level ones, their sub-categories indented below. */
export default function AdminCategories() {
  const dispatch = useAppDispatch();
  const { values, update } = useListParams({ q: '', usage: '', sort: '' });
  const { data, isLoading, isFetching } = useGetAdminCategoriesQuery({ q: values.q, usage: values.usage as Usage });
  const [deleteCategory] = useDeleteCategoryMutation();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);

  useEffect(() => {
    document.title = 'Categories · Admin';
  }, []);

  const askDelete = (c: AdminCategory) =>
    confirm.ask({
      title: 'Delete category?',
      message: (
        <>
          <strong>{c.name}</strong> will be deleted. This cannot be undone.
        </>
      ),
      confirmLabel: 'Delete',
      danger: true,
      run: async () => {
        try {
          await deleteCategory(c.id).unwrap();
          dispatch(showToast({ message: `Category ${c.name} was deleted.` }));
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  // Sorted by a column: a flat list (each sub-category names its parent); otherwise the tree.
  const sort = parseSort(values.sort);
  const rows = data
    ? sortRows(data, sort, (c, key) =>
        key === 'books' ? c.bookCount : key === 'children' ? c.childCount : key === 'slug' ? c.slug : c.name,
      )
    : undefined;
  const flat = sort.length > 0 || !!values.q;

  const columns: Column<AdminCategory>[] = [
    {
      key: 'name',
      sortKey: 'name',
      header: 'Name',
      render: (c) => (
        <span
          className={`flex items-center gap-1.5 ${c.parentId && !flat ? 'pl-5' : !c.parentId ? 'font-semibold' : ''}`}
        >
          {c.parentId && !flat && <CornerDownRight size={14} className="text-charcoal/40" aria-hidden="true" />}
          {c.name}
          {c.parentId && flat && <span className="text-xs text-charcoal/50">in {c.parentName}</span>}
        </span>
      ),
    },
    {
      key: 'slug',
      sortKey: 'slug',
      header: 'Slug',
      render: (c) => <code className="text-xs text-charcoal/60">{c.slug}</code>,
    },
    {
      key: 'books',
      sortKey: 'books',
      header: 'Books',
      className: 'text-right',
      render: (c) =>
        c.bookCount > 0 ? (
          <Link to={`/admin/products?categoryIds=${c.id}`} className="font-semibold text-forest hover:underline">
            {c.bookCount}
          </Link>
        ) : (
          <span className="text-charcoal/40">0</span>
        ),
    },
    {
      key: 'children',
      sortKey: 'children',
      header: 'Sub-categories',
      className: 'text-right',
      render: (c) => (c.parentId ? <span className="text-charcoal/30">—</span> : c.childCount),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-24 text-right',
      render: (c) => (
        <span className="inline-flex gap-1">
          <button
            type="button"
            onClick={() => setEditing(c)}
            aria-label={`Edit ${c.name}`}
            className={buttonClass.icon}
          >
            <Pencil size={16} />
          </button>
          <DeleteButton
            compact
            deletable={c.deletable}
            reasons={c.blockedReasons}
            label={`Delete ${c.name}`}
            onDelete={() => askDelete(c)}
          />
        </span>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Two levels: top-level categories and their sub-categories. A category can be deleted once it has no books and no sub-categories."
        actions={
          <button type="button" onClick={() => setEditing('new')} className={buttonClass.primary}>
            <Plus size={16} /> Add category
          </button>
        }
      />
      <Toolbar
        active={!!values.q || !!values.usage || !!values.sort}
        onClear={() => update({ q: '', usage: '', sort: '' })}
      >
        <SearchInput
          value={values.q}
          onChange={(q) => update({ q })}
          placeholder="Search by name or slug"
          label="Search categories"
        />
        <FilterSelect
          label="Delete"
          value={values.usage as Usage}
          onChange={(usage) => update({ usage })}
          options={USAGE_OPTIONS}
        />
      </Toolbar>
      {data && (
        <p className="mb-2 text-xs text-charcoal/60" aria-live="polite">
          {data.length} {data.length === 1 ? 'category' : 'categories'}
        </p>
      )}
      <DataTable
        caption="Categories"
        columns={columns}
        rows={rows}
        rowKey={(c) => c.id}
        sort={sort}
        onSort={(key) => update({ sort: formatSort(toggleSort(sort, key)) })}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        empty="No category matches these filters."
      />
      <CategoryDialog editing={editing} categories={data ?? []} onClose={() => setEditing(null)} />
      {confirm.dialog}
    </>
  );
}

function CategoryDialog({
  editing,
  categories,
  onClose,
}: {
  editing: AdminCategory | 'new' | null;
  categories: AdminCategory[];
  onClose: () => void;
}) {
  const isNew = editing === 'new';
  return (
    <Modal open={editing !== null} title={isNew ? 'Add category' : 'Edit category'} onClose={onClose}>
      {editing !== null && (
        <CategoryForm
          key={isNew ? 'new' : editing.id}
          category={isNew ? null : editing}
          categories={categories}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

function CategoryForm({
  category,
  categories,
  onClose,
}: {
  category: AdminCategory | null;
  categories: AdminCategory[];
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const [create, { isLoading: creating }] = useCreateCategoryMutation();
  const [save, { isLoading: saving }] = useUpdateCategoryMutation();
  const [form, setForm] = useState<CategoryInput>({
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    parentId: category?.parentId ?? null,
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  // A top-level category with sub-categories must stay top-level; a category can't be its own parent.
  const { data: lookups } = useGetAdminLookupsQuery();
  // Every top-level category (the list may be filtered), except itself.
  const parents = (lookups?.categories ?? categories).filter((c) => c.parentId === null && c.id !== category?.id);
  const lockedTopLevel = !!category && category.childCount > 0;

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: typeof errors = {
      name: !form.name.trim()
        ? 'Name is required'
        : form.name.trim().length > 100
          ? 'Use at most 100 characters'
          : null,
      slug:
        form.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)
          ? 'Use lowercase letters, digits and single hyphens'
          : form.slug.length > 120
            ? 'Use at most 120 characters'
            : null,
    };
    setErrors(next);
    setBanner(null);
    if (Object.values(next).some(Boolean)) return;
    const body = { ...form, name: form.name.trim(), slug: form.slug.trim() };
    try {
      if (category) await save({ id: category.id, ...body }).unwrap();
      else await create(body).unwrap();
      dispatch(showToast({ message: category ? 'Category saved.' : `Category ${body.name} was added.` }));
      onClose();
    } catch (caught) {
      setBanner(routeFieldError(adminError(caught), FIELDS, (f, m) => setErrors((e) => ({ ...e, [f]: m }))));
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
      {banner && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {banner}
        </p>
      )}
      <FormField
        label="Name"
        value={form.name}
        maxLength={100}
        onChange={(e) => {
          setForm((f) => ({ ...f, name: e.target.value }));
          setErrors((er) => ({ ...er, name: null }));
        }}
        error={errors.name}
      />
      <FormField
        label="Slug"
        optional
        value={form.slug}
        maxLength={120}
        placeholder={slugify(form.name) || 'worked-out-from-the-name'}
        onChange={(e) => {
          setForm((f) => ({ ...f, slug: e.target.value.toLowerCase() }));
          setErrors((er) => ({ ...er, slug: null }));
        }}
        error={errors.slug}
        hint="Used in the store's links. Leave empty to build it from the name."
      />
      <SelectField
        label="Parent category"
        value={form.parentId ?? ''}
        disabled={lockedTopLevel}
        onChange={(e) => {
          setForm((f) => ({ ...f, parentId: e.target.value ? Number(e.target.value) : null }));
          setErrors((er) => ({ ...er, parentId: null }));
        }}
        error={errors.parentId}
        hint={lockedTopLevel ? 'It has sub-categories, so it stays top-level.' : 'Two levels at most.'}
      >
        <option value="">— None (top-level) —</option>
        {parents.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={creating || saving} className={buttonClass.primary}>
          {category ? 'Save' : 'Add category'}
        </button>
      </div>
    </form>
  );
}
