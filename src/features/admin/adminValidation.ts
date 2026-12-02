import type { AccountUpdateInput, BookInput, SupplierInput, VariantInput } from '@/types/admin.types';

// Same rules as the backend (dto/admin/*, services/admin/*), checked before sending. The server
// checks again, including what only it can know (duplicate slug / SKU / ISBN / email).

/** "Đắc Nhân Tâm!" -> "dac-nhan-tam" (as BookService.slugify on the backend). */
export function slugify(text: string): string {
  return text
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const URL = /^https?:\/\/\S+$/;
const SKU = /^[A-Za-z0-9._-]+$/;
const ISBN = /^[0-9X-]{10,17}$/;
const PHONE = /^[0-9+\-\s().]{8,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors<K extends string> = Partial<Record<K, string | null>>;

const length = (value: string, max: number, label: string, required = false) => {
  const v = value.trim();
  if (required && !v) return `${label} is required`;
  return v.length > max ? `Use at most ${max} characters` : null;
};

export type BookField = 'title' | 'slug' | 'categoryId' | 'coverImageUrl' | 'language' | 'contributors';

export function validateBook(input: BookInput): Errors<BookField> {
  return {
    title: length(input.title, 255, 'Title', true),
    slug:
      input.slug && !SLUG.test(input.slug)
        ? 'Use lowercase letters, digits and single hyphens'
        : length(input.slug, 280, 'Slug'),
    categoryId: input.categoryId ? null : 'Choose a category',
    coverImageUrl:
      input.coverImageUrl.trim() && !URL.test(input.coverImageUrl.trim())
        ? 'Enter a link starting with http:// or https://'
        : length(input.coverImageUrl, 500, 'Cover image URL'),
    language: length(input.language, 10, 'Language', true),
    contributors: input.contributors.some((c) => c.role === 'AUTHOR')
      ? null
      : 'Add at least one author with the role Author',
  };
}

export type VariantField =
  | 'formatType'
  | 'sku'
  | 'isbn'
  | 'coverPrice'
  | 'salePrice'
  | 'publicationYear'
  | 'pageCount'
  | 'weightGrams'
  | 'fileFormat'
  | 'fileStorageKey'
  | 'royaltyPercentage'
  | 'priceChangeReason';

const positive = (value: number | null, label: string) =>
  value !== null && (!Number.isInteger(value) || value <= 0) ? `${label} must be a positive whole number` : null;

export function validateVariant(input: VariantInput): Errors<VariantField> {
  const digital = input.formatType === 'EBOOK' || input.formatType === 'AUDIOBOOK';
  const audio = input.formatType === 'AUDIOBOOK';
  const file = input.digital?.fileFormat;
  return {
    sku: !input.sku.trim()
      ? 'SKU is required'
      : !SKU.test(input.sku.trim())
        ? "Use letters, digits, '.', '_' and '-'"
        : length(input.sku, 50, 'SKU'),
    isbn: input.isbn.trim() && !ISBN.test(input.isbn.trim()) ? 'ISBN: 10 to 17 digits, hyphens or X' : null,
    coverPrice: !(input.coverPrice >= 1000) ? 'Cover price must be at least 1.000 ₫' : null,
    salePrice: !(input.salePrice >= 1000)
      ? 'Sale price must be at least 1.000 ₫'
      : input.salePrice > input.coverPrice
        ? 'The sale price cannot be above the cover price'
        : null,
    publicationYear:
      input.publicationYear !== null && (input.publicationYear < 1000 || input.publicationYear > 2100)
        ? 'Enter a valid year'
        : null,
    pageCount: positive(input.pageCount, 'Page count'),
    weightGrams: positive(input.weightGrams, 'Weight'),
    fileFormat: !digital
      ? null
      : !file
        ? 'Choose a file format'
        : audio !== (file === 'MP3' || file === 'M4B')
          ? audio
            ? 'An audiobook file must be MP3 or M4B'
            : 'An e-book file must be EPUB or PDF'
          : null,
    fileStorageKey: digital && !input.digital?.fileStorageKey.trim() ? 'File storage key is required' : null,
    royaltyPercentage:
      digital &&
      input.digital?.royaltyPercentage !== null &&
      input.digital?.royaltyPercentage !== undefined &&
      (input.digital.royaltyPercentage < 0 || input.digital.royaltyPercentage > 100)
        ? 'Royalty must be between 0 and 100'
        : null,
    priceChangeReason: length(input.priceChangeReason, 255, 'Reason'),
  };
}

export type AccountField = 'fullName' | 'email' | 'phone' | 'status';

export function validateAccount(input: AccountUpdateInput): Errors<AccountField> {
  return {
    fullName: length(input.fullName, 150, 'Full name', true),
    email: !input.email.trim() ? 'Email is required' : EMAIL.test(input.email.trim()) ? null : 'Enter a valid email',
    phone: input.phone.trim() && !PHONE.test(input.phone.trim()) ? 'Enter a valid phone number' : null,
  };
}

const TAX_CODE = /^\d{10}(-\d{3})?$/;
const SUPPLIER_PHONE = /^[0-9+\-\s().]+$/;

export type SupplierField = 'name' | 'type' | 'taxCode' | 'contactName' | 'phone' | 'email' | 'address' | 'status';

export function validateSupplier(input: SupplierInput): Errors<SupplierField> {
  const phone = input.phone.trim();
  const email = input.email.trim();
  return {
    name: length(input.name, 200, 'Name', true),
    taxCode:
      input.taxCode.trim() && !TAX_CODE.test(input.taxCode.trim())
        ? 'Use 10 digits, or 10 digits and -000 for a branch'
        : null,
    contactName: length(input.contactName, 150, 'Contact name'),
    phone:
      phone && !SUPPLIER_PHONE.test(phone)
        ? 'Use digits and + ( ) . - only'
        : phone.length > 20
          ? 'Use at most 20 characters'
          : null,
    email: email && !EMAIL.test(email) ? 'Enter a valid email' : length(input.email, 255, 'Email'),
    address: length(input.address, 300, 'Address'),
  };
}

export const hasErrors = (errors: object) => Object.values(errors).some(Boolean);
