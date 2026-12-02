import { useState, type SubmitEvent } from 'react';
import { Plus, UserPlus, X } from 'lucide-react';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import BookCover from '@/components/common/BookCover/BookCover';
import type { AuthorRole } from '@/types/bookDetail.types';
import type { AdminBookDetail, AdminLookups, BookInput, BookStatus } from '@/types/admin.types';
import { useCreateAuthorMutation } from '../../services/adminApi';
import { slugify, validateBook, hasErrors, type BookField } from '../../adminValidation';
import { adminError, routeFieldError } from '../../adminErrors';
import { BOOK_STATUS } from '../../adminLabels';
import { Panel } from '../AdminUi/AdminUi';
import { buttonClass } from '../../adminStyles';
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
 * under their fields (duplicate slug...).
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
  const languages = LANGUAGES.some((l) => l.value === form.language)
    ? LANGUAGES
    : [...LANGUAGES, { value: form.language, label: form.language }];

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      <form onSubmit={(e) => void submit(e)} noValidate>
        <Panel title="Book details">
          {banner && (
            <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
              {banner}
            </p>
          )}
          <div className="grid gap-5 md:grid-cols-[1fr_9rem]">
            <div className="space-y-4">
              <FormField
                label="Title"
                value={form.title}
                maxLength={255}
                onChange={(e) => set('title', e.target.value)}
                error={errors.title}
              />
              <FormField
                label="Slug"
                optional
                value={form.slug}
                maxLength={280}
                placeholder={slugify(form.title) || 'worked-out-from-the-title'}
                onChange={(e) => set('slug', e.target.value.toLowerCase())}
                error={errors.slug}
                hint="The book's link in the store. Leave empty to build it from the title."
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <SelectField
                  label="Category"
                  value={form.categoryId ?? ''}
                  onChange={(e) => set('categoryId', e.target.value ? Number(e.target.value) : null)}
                  error={errors.categoryId}
                >
                  <option value="">— Choose —</option>
                  {roots.map((root) => (
                    <optgroup key={root.id} label={root.name}>
                      <option value={root.id}>{root.name}</option>
                      {lookups.categories
                        .filter((c) => c.parentId === root.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {root.name} › {c.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </SelectField>
                <SelectField
                  label="Language"
                  value={form.language}
                  onChange={(e) => set('language', e.target.value)}
                  error={errors.language}
                >
                  {languages.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  label="Status"
                  value={form.status}
                  onChange={(e) => set('status', e.target.value as BookStatus)}
                  hint={form.status === 'ACTIVE' ? 'Shown in the store' : 'Not shown in the store'}
                >
                  {(Object.keys(BOOK_STATUS) as BookStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {BOOK_STATUS[s].label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <FormField
                label="Cover image URL"
                optional
                type="url"
                value={form.coverImageUrl}
                maxLength={500}
                placeholder="https://…"
                onChange={(e) => set('coverImageUrl', e.target.value)}
                error={errors.coverImageUrl}
              />
              <TextAreaField
                label="Description"
                optional
                rows={5}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>
            <div className="order-first md:order-none">
              <p className="mb-1 text-sm font-semibold">Cover</p>
              <BookCover
                key={form.coverImageUrl}
                src={form.coverImageUrl.trim() || null}
                title={form.title || 'No title'}
                iconSize={24}
                className="w-28 rounded-md ring-1 ring-charcoal/10 md:w-full"
              />
            </div>
          </div>

          <fieldset className="mt-6 border-t border-charcoal/10 pt-5">
            <legend className="sr-only">Authors and contributors</legend>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">Authors and contributors</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    set('contributors', [
                      ...form.contributors,
                      {
                        authorId: lookups.authors[0]?.id ?? 0,
                        role: form.contributors.length ? 'TRANSLATOR' : 'AUTHOR',
                      },
                    ])
                  }
                  className={buttonClass.secondary}
                >
                  <Plus size={14} /> Add contributor
                </button>
                <button type="button" onClick={() => setNewAuthor(true)} className={buttonClass.secondary}>
                  <UserPlus size={14} /> New author
                </button>
              </div>
            </div>
            {form.contributors.length === 0 && (
              <p className="text-sm text-charcoal/50">No contributor yet. Add at least one author.</p>
            )}
            <ul className="space-y-2">
              {form.contributors.map((c, index) => (
                <li key={index} className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Contributor ${index + 1}`}
                    value={c.authorId}
                    onChange={(e) =>
                      set(
                        'contributors',
                        form.contributors.map((x, i) => (i === index ? { ...x, authorId: Number(e.target.value) } : x)),
                      )
                    }
                    className="min-w-0 flex-1 rounded-md border border-charcoal/20 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    {lookups.authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Role of contributor ${index + 1}`}
                    value={c.role}
                    onChange={(e) =>
                      set(
                        'contributors',
                        form.contributors.map((x, i) =>
                          i === index ? { ...x, role: e.target.value as AuthorRole } : x,
                        ),
                      )
                    }
                    className="w-36 rounded-md border border-charcoal/20 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        'contributors',
                        form.contributors.filter((_, i) => i !== index),
                      )
                    }
                    aria-label={`Remove contributor ${index + 1}`}
                    className={buttonClass.icon}
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
            {errors.contributors && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {errors.contributors}
              </p>
            )}
          </fieldset>

          <div className="mt-6 flex justify-end border-t border-charcoal/10 pt-4">
            <button type="submit" disabled={saving} className={buttonClass.primary}>
              {book ? 'Save book details' : 'Create book'}
            </button>
          </div>
        </Panel>
      </form>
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
