import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Plus, UserPlus, X } from 'lucide-react-native';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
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
          <Text
            accessibilityRole="alert"
            style={{ borderRadius: 6, backgroundColor: colors.red50, padding: 12, fontSize: 13, color: colors.red700 }}
          >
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
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <BookCover
            key={form.coverImageUrl}
            src={form.coverImageUrl.trim() || null}
            title={form.title || 'No title'}
            iconSize={20}
            style={{ width: 72, borderRadius: 6, borderWidth: 1, borderColor: colors.charcoal10 }}
          />
          <View style={{ flex: 1 }}>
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
        </View>
        <TextAreaField
          label="Description"
          optional
          rows={5}
          value={form.description}
          onChangeText={(t) => set('description', t)}
        />

        <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 16 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>Authors and contributors</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
          </View>
          {form.contributors.length === 0 && (
            <Text style={{ fontSize: 13, color: colors.charcoal50 }}>No contributor yet. Add at least one author.</Text>
          )}
          {form.contributors.map((c, index) => (
            <View
              key={index}
              style={{ gap: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10, padding: 12 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.charcoal60 }}>
                  Contributor {index + 1}
                </Text>
                <Pressable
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
                </Pressable>
              </View>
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
            </View>
          ))}
          {errors.contributors && (
            <Text accessibilityRole="alert" style={{ fontSize: 12, color: colors.red600 }}>
              {errors.contributors}
            </Text>
          )}
        </View>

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
