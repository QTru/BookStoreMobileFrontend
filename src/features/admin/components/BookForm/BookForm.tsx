import { useState } from 'react';
import { Text, View, XStack, YStack } from 'tamagui';
import { Plus, UserPlus, X } from 'lucide-react-native';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import BookCover from '@/components/common/BookCover/BookCover';
import Button from '@/components/common/Button/Button';
import { colors } from '@/styles/colors';
import type { AuthorRole } from '@/types/bookDetail.types';
import type { AdminBookDetail, AdminLookups, BookInput, BookStatus } from '@/types/admin.types';
import { useCreateAuthorMutation } from '../../services/adminApi';
import { slugify, validateBook, hasErrors, type BookField } from '../../adminValidation';
import { adminError, routeFieldError } from '../../adminErrors';
import { BOOK_STATUS } from '../../adminLabels';
import { Panel } from '../AdminUi/AdminUi';
import NameDialog from '../NameDialog/NameDialog';

const ROLES: { value: AuthorRole; label: string }[] = [
  { value: 'AUTHOR', label: 'Author' },
  { value: 'TRANSLATOR', label: 'Translator' },
  { value: 'ILLUSTRATOR', label: 'Illustrator' },
  { value: 'EDITOR', label: 'Editor' },
];

const LANGUAGES = [
  { value: 'vi', label: 'Vietnamese' },
  { value: 'en', label: 'English' },
];

const FIELDS: readonly BookField[] = ['title', 'slug', 'categoryId', 'coverImageUrl', 'language', 'contributors'];

const toInput = (book: AdminBookDetail | null): BookInput => ({
  title: book?.title ?? '',
  slug: book?.slug ?? '',
  description: book?.description ?? '',
  categoryId: book?.categoryId ?? null,
  coverImageUrl: book?.coverImageUrl ?? '',
  language: book?.language ?? 'vi',
  status: book?.status ?? 'ACTIVE',
  contributors: book?.contributors.map(({ authorId, role }) => ({ authorId, role })) ?? [],
});

/**
 * The book's own details (title, category, authors...). `save` sends them; the server's errors go
 * under their fields (duplicate slug...). The cover is a URL field, as on the web (no file upload).
 */
export default function BookForm({
  book,
  lookups,
  saving,
  save,
}: {
  book: AdminBookDetail | null;
  lookups: AdminLookups;
  saving: boolean;
  save: (input: BookInput) => Promise<unknown>;
}) {
  const [form, setForm] = useState<BookInput>(() => toInput(book));
  const [errors, setErrors] = useState<Partial<Record<BookField, string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [newAuthor, setNewAuthor] = useState(false);
  const [createAuthor] = useCreateAuthorMutation();

  const set = <K extends keyof BookInput>(key: K, value: BookInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: null }));
  };

  const roots = lookups.categories.filter((c) => c.parentId === null);
  const categoryOptions = [
    { value: '', label: '— Choose —' },
    ...roots.flatMap((root) => [
      { value: String(root.id), label: root.name },
      ...lookups.categories
        .filter((c) => c.parentId === root.id)
        .map((c) => ({ value: String(c.id), label: `${root.name} › ${c.name}` })),
    ]),
  ];
  const languages = LANGUAGES.some((l) => l.value === form.language)
    ? LANGUAGES
    : [...LANGUAGES, { value: form.language, label: form.language }];
  const authorOptions = lookups.authors.map((a) => ({ value: String(a.id), label: a.name }));

  const submit = async () => {
    const next = validateBook(form);
    setErrors(next);
    setBanner(null);
    if (hasErrors(next)) return;
    try {
      await save({
        ...form,
        title: form.title.trim(),
        slug: form.slug.trim(),
        coverImageUrl: form.coverImageUrl.trim(),
      });
    } catch (caught) {
      setBanner(routeFieldError(adminError(caught), FIELDS, (f, m) => setErrors((e) => ({ ...e, [f]: m }))));
    }
  };

  return (
    <>
      <Panel title="Book details" style={{ gap: 16 }}>
        {banner && (
          <Text role="alert" rounded={6} bg="red50" p={12} fontSize={13} color="red700" text="left">
            {banner}
          </Text>
        )}
        <FormField
          label="Title"
          value={form.title}
          maxLength={255}
          onChangeText={(t) => set('title', t)}
          error={errors.title}
        />
        <FormField
          label="Slug"
          optional
          value={form.slug}
          maxLength={280}
          autoCapitalize="none"
          placeholder={slugify(form.title) || 'worked-out-from-the-title'}
          onChangeText={(t) => set('slug', t.toLowerCase())}
          error={errors.slug}
          hint="The book's link in the store. Leave empty to build it from the title."
        />
        <SelectField
          label="Category"
          value={form.categoryId === null ? '' : String(form.categoryId)}
          options={categoryOptions}
          onValueChange={(v) => set('categoryId', v ? Number(v) : null)}
          error={errors.categoryId}
        />
        <SelectField
          label="Language"
          value={form.language}
          options={languages}
          onValueChange={(v) => set('language', v)}
          error={errors.language}
        />
        <SelectField
          label="Status"
          value={form.status}
          options={(Object.keys(BOOK_STATUS) as BookStatus[]).map((s) => ({ value: s, label: BOOK_STATUS[s].label }))}
          onValueChange={(v) => set('status', v as BookStatus)}
          hint={form.status === 'ACTIVE' ? 'Shown in the store' : 'Not shown in the store'}
        />
        <XStack gap={12} items="flex-start">
          <BookCover
            key={form.coverImageUrl}
            src={form.coverImageUrl.trim() || null}
            title={form.title || 'No title'}
            iconSize={20}
            style={{ width: 72, borderRadius: 6, borderWidth: 1, borderColor: colors.charcoal10 }}
          />
          <View flex={1}>
            <FormField
              label="Cover image URL"
              optional
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              value={form.coverImageUrl}
              maxLength={500}
              placeholder="https://…"
              onChangeText={(t) => set('coverImageUrl', t)}
              error={errors.coverImageUrl}
            />
          </View>
        </XStack>
        <TextAreaField
          label="Description"
          optional
          rows={5}
          value={form.description}
          onChangeText={(t) => set('description', t)}
        />

        <YStack gap={12} borderTopWidth={1} borderTopColor="charcoal10" pt={16}>
          <Text fontSize={14} fontWeight="700" color="charcoal" text="left">
            Authors and contributors
          </Text>
          <XStack flexWrap="wrap" gap={8}>
            <Button
              variant="outline"
              size="sm"
              icon={<Plus size={14} color={colors.charcoal} />}
              onPress={() =>
                set('contributors', [
                  ...form.contributors,
                  { authorId: lookups.authors[0]?.id ?? 0, role: form.contributors.length ? 'TRANSLATOR' : 'AUTHOR' },
                ])
              }
            >
              Add contributor
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<UserPlus size={14} color={colors.charcoal} />}
              onPress={() => setNewAuthor(true)}
            >
              New author
            </Button>
          </XStack>
          {form.contributors.length === 0 && (
            <Text fontSize={13} color="charcoal50" text="left">
              No contributor yet. Add at least one author.
            </Text>
          )}
          {form.contributors.map((c, index) => (
            <YStack key={index} gap={8} rounded={8} borderWidth={1} borderColor="charcoal10" p={12}>
              <XStack items="center" justify="space-between">
                <Text fontSize={12} fontWeight="600" color="charcoal60">
                  Contributor {index + 1}
                </Text>
                <PressableScale
                  onPress={() =>
                    set(
                      'contributors',
                      form.contributors.filter((_, i) => i !== index),
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Remove contributor ${index + 1}`}
                  hitSlop={8}
                >
                  <X size={18} color={colors.charcoal60} />
                </PressableScale>
              </XStack>
              <SelectField
                label="Person"
                value={String(c.authorId)}
                options={authorOptions}
                onValueChange={(v) =>
                  set(
                    'contributors',
                    form.contributors.map((x, i) => (i === index ? { ...x, authorId: Number(v) } : x)),
                  )
                }
              />
              <SelectField
                label="Role"
                value={c.role}
                options={ROLES}
                onValueChange={(v) =>
                  set(
                    'contributors',
                    form.contributors.map((x, i) => (i === index ? { ...x, role: v as AuthorRole } : x)),
                  )
                }
              />
            </YStack>
          ))}
          {errors.contributors && (
            <Text role="alert" fontSize={12} color="red600" text="left">
              {errors.contributors}
            </Text>
          )}
        </YStack>

        <Button onPress={() => void submit()} loading={saving} fullWidth>
          {book ? 'Save book details' : 'Create book'}
        </Button>
      </Panel>
      <NameDialog
        open={newAuthor}
        title="New author"
        label="Author name"
        onClose={() => setNewAuthor(false)}
        create={async (name) => {
          const author = await createAuthor(name).unwrap();
          set('contributors', [
            ...form.contributors,
            { authorId: author.id, role: form.contributors.some((x) => x.role === 'AUTHOR') ? 'TRANSLATOR' : 'AUTHOR' },
          ]);
        }}
      />
    </>
  );
}
