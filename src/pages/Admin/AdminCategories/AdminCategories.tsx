import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CornerDownRight, Pencil, Plus, Tags } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import Button from '@/components/common/Button/Button';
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
import { parseSort, sortRows } from '@/features/admin/sorting';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import ListControls, { FilterSelect } from '@/features/admin/components/ListControls/ListControls';
import { AdminCard, AdminPageHeader, DeleteButton } from '@/features/admin/components/AdminUi/AdminUi';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { colors } from '@/styles/colors';
import type { AdminCategory, CategoryInput, Usage } from '@/types/admin.types';

const FIELDS = ['name', 'slug', 'parentId'] as const;
type Field = (typeof FIELDS)[number];

const SORT_OPTIONS = [
  { key: 'name', label: 'Name' },
  { key: 'slug', label: 'Slug' },
  { key: 'books', label: 'Books' },
  { key: 'children', label: 'Sub-categories' },
];

/** Categories as a two-level tree: top-level ones, their sub-categories indented below. */
export default function AdminCategories() {
  const dispatch = useAppDispatch();
  const { values, update } = useListParams({ q: '', usage: '', sort: '' });
  const { data, isLoading, isFetching, error, refetch } = useGetAdminCategoriesQuery({
    q: values.q,
    usage: values.usage as Usage,
  });
  const [deleteCategory] = useDeleteCategoryMutation();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);

  const askDelete = (c: AdminCategory) =>
    confirm.ask({
      title: 'Delete category?',
      message: `${c.name} will be deleted. This cannot be undone.`,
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

  // Sorted by a key: a flat list (each sub-category names its parent); otherwise the tree.
  const sort = parseSort(values.sort);
  const rows = data
    ? sortRows(data, sort, (c, key) =>
        key === 'books' ? c.bookCount : key === 'children' ? c.childCount : key === 'slug' ? c.slug : c.name,
      )
    : undefined;
  const flat = sort.length > 0 || !!values.q;

  const renderItem = (c: AdminCategory) => {
    const sub = !!c.parentId && !flat;
    return (
      <AdminCard style={sub ? { marginLeft: 20 } : undefined}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {sub && <CornerDownRight size={14} color={colors.charcoal50} />}
            <Text style={{ flexShrink: 1, fontSize: 15, fontWeight: c.parentId ? '400' : '700', color: colors.charcoal }}>
              {c.name}
            </Text>
            {c.parentId && flat && <Text style={{ fontSize: 12, color: colors.charcoal50 }}>in {c.parentName}</Text>}
          </View>
          <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{c.slug}</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {c.bookCount > 0 ? (
              <Pressable onPress={() => router.push(`/admin/products?categoryIds=${c.id}`)} hitSlop={6}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.forest }}>{c.bookCount} books</Text>
              </Pressable>
            ) : (
              <Text style={{ fontSize: 12, color: colors.charcoal50 }}>0 books</Text>
            )}
            {!c.parentId && (
              <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{c.childCount} sub-categories</Text>
            )}
          </View>
          {!c.deletable && c.blockedReasons.length > 0 && (
            <Text style={{ fontSize: 11, color: colors.charcoal50 }}>Cannot delete: {c.blockedReasons.join('; ')}.</Text>
          )}
        </View>
        <Pressable
          onPress={() => setEditing(c)}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${c.name}`}
          hitSlop={8}
          style={{ padding: 6 }}
        >
          <Pencil size={18} color={colors.charcoal60} />
        </Pressable>
        <DeleteButton
          compact
          deletable={c.deletable}
          reasons={c.blockedReasons}
          label={`Delete ${c.name}`}
          onDelete={() => askDelete(c)}
        />
      </AdminCard>
    );
  };

  return (
    <>
      <AdminList
        data={rows}
        renderItem={renderItem}
        keyExtractor={(c) => c.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        error={error ? toQueryError(error as QueryError)?.message : null}
        onRetry={() => void refetch()}
        onRefresh={() => refetch()}
        skeletonHeight={80}
        empty={{ title: 'No category matches these filters.', icon: Tags }}
        fab={{ label: 'Add category', onPress: () => setEditing('new'), icon: <Plus size={18} color={colors.white} /> }}
        header={
          <View style={{ gap: 12 }}>
            <AdminPageHeader description="Two levels: top-level categories and their sub-categories. A category can be deleted once it has no books and no sub-categories." />
            <ListControls
              search={{
                value: values.q,
                onChange: (q) => update({ q }),
                placeholder: 'Search by name or slug',
                label: 'Search categories',
              }}
              sort={{ options: SORT_OPTIONS, value: values.sort, onChange: (sort) => update({ sort }) }}
              filterCount={values.usage ? 1 : 0}
              onClear={() => update({ q: '', usage: '', sort: '' })}
              filters={
                <FilterSelect
                  label="Delete"
                  value={values.usage}
                  onChange={(usage) => update({ usage })}
                  options={USAGE_OPTIONS}
                />
              }
            />
            {data && (
              <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                {data.length} {data.length === 1 ? 'category' : 'categories'}
              </Text>
            )}
          </View>
        }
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
    <Modal open={editing !== null} title={isNew ? 'Add category' : 'Edit category'} onClose={onClose} variant="sheet">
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

  const submit = async () => {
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
    <View style={{ gap: 16 }}>
      {banner && (
        <Text accessibilityRole="alert" style={{ borderRadius: 6, backgroundColor: colors.red50, padding: 12, fontSize: 13, color: colors.red700 }}>
          {banner}
        </Text>
      )}
      <FormField
        label="Name"
        value={form.name}
        maxLength={100}
        onChangeText={(name) => {
          setForm((f) => ({ ...f, name }));
          setErrors((er) => ({ ...er, name: null }));
        }}
        error={errors.name}
      />
      <FormField
        label="Slug"
        optional
        value={form.slug}
        maxLength={120}
        autoCapitalize="none"
        placeholder={slugify(form.name) || 'worked-out-from-the-name'}
        onChangeText={(text) => {
          setForm((f) => ({ ...f, slug: text.toLowerCase() }));
          setErrors((er) => ({ ...er, slug: null }));
        }}
        error={errors.slug}
        hint="Used in the store's links. Leave empty to build it from the name."
      />
      <SelectField
        label="Parent category"
        value={form.parentId === null ? '' : String(form.parentId)}
        disabled={lockedTopLevel}
        options={[
          { value: '', label: '— None (top-level) —' },
          ...parents.map((p) => ({ value: String(p.id), label: p.name })),
        ]}
        onValueChange={(v) => {
          setForm((f) => ({ ...f, parentId: v ? Number(v) : null }));
          setErrors((er) => ({ ...er, parentId: null }));
        }}
        error={errors.parentId}
        hint={lockedTopLevel ? 'It has sub-categories, so it stays top-level.' : 'Two levels at most.'}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
        <Button variant="outline" onPress={onClose}>
          Cancel
        </Button>
        <Button onPress={() => void submit()} loading={creating || saving}>
          {category ? 'Save' : 'Add category'}
        </Button>
      </View>
    </View>
  );
}
