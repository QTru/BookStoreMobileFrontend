import { useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Pressable } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import { router } from 'expo-router';
import { CornerDownRight, Pencil, Plus, Tags } from 'lucide-react-native';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { ADMIN_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';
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
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminCategoriesQuery(
    {
      q: values.q,
      usage: values.usage as Usage,
    },
    usePolling(ADMIN_POLL_MS),
  );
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

  const renderItem = (c: AdminCategory, index: number) => {
    const sub = !!c.parentId && !flat;
    return (
      <Animated.View entering={index < 10 ? FadeInDown.duration(220) : undefined}>
        <AdminCard style={sub ? { marginLeft: 20 } : undefined}>
          <YStack flex={1} gap={2}>
            <XStack items="center" gap={6}>
              {sub && <CornerDownRight size={14} color={colors.charcoal50} />}
              <Text shrink={1} fontSize={15} fontWeight={c.parentId ? '400' : '700'} color="charcoal" text="left">
                {c.name}
              </Text>
              {c.parentId && flat && (
                <Text fontSize={12} color="charcoal50">
                  in {c.parentName}
                </Text>
              )}
            </XStack>
            <Text fontSize={12} color="charcoal60" text="left">
              {c.slug}
            </Text>
            <XStack gap={12}>
              {c.bookCount > 0 ? (
                <Pressable onPress={() => router.push(`/admin/products?categoryIds=${c.id}`)} hitSlop={6}>
                  <Text fontSize={12} fontWeight="700" color="forest">
                    {c.bookCount} books
                  </Text>
                </Pressable>
              ) : (
                <Text fontSize={12} color="charcoal50">
                  0 books
                </Text>
              )}
              {!c.parentId && (
                <Text fontSize={12} color="charcoal60">
                  {c.childCount} sub-categories
                </Text>
              )}
            </XStack>
            {!c.deletable && c.blockedReasons.length > 0 && (
              <Text fontSize={11} color="charcoal50" text="left">
                Cannot delete: {c.blockedReasons.join('; ')}.
              </Text>
            )}
          </YStack>
          <PressableScale
            onPress={() => setEditing(c)}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${c.name}`}
            hitSlop={8}
            style={{ padding: 6 }}
          >
            <Pencil size={18} color={colors.charcoal60} />
          </PressableScale>
          <DeleteButton
            compact
            deletable={c.deletable}
            reasons={c.blockedReasons}
            label={`Delete ${c.name}`}
            onDelete={() => askDelete(c)}
          />
        </AdminCard>
      </Animated.View>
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
        error={error && data === undefined ? toQueryError(error as QueryError)?.message : null}
        onRetry={() => void refetch()}
        onRefresh={() => refetch()}
        skeletonHeight={80}
        empty={{ title: 'No category matches these filters.', icon: Tags }}
        fab={{ label: 'Add category', onPress: () => setEditing('new'), icon: <Plus size={18} color={colors.white} /> }}
        header={
          <YStack gap={12}>
            <StaleBanner show={isError && data !== undefined} onRetry={() => void refetch()} />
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
              <Text fontSize={12} color="charcoal60" text="left">
                {data.length} {data.length === 1 ? 'category' : 'categories'}
              </Text>
            )}
          </YStack>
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
    <YStack gap={16}>
      {banner && (
        <Text role="alert" rounded={6} bg="red50" p={12} fontSize={13} color="red700" text="left">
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
      <XStack justify="flex-end" gap={8}>
        <Button variant="outline" onPress={onClose}>
          Cancel
        </Button>
        <Button onPress={() => void submit()} loading={creating || saving}>
          {category ? 'Save' : 'Add category'}
        </Button>
      </XStack>
    </YStack>
  );
}
