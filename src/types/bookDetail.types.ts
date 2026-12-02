import type { BookSummary, Category, FormatType } from './catalogue.types';

// Mirrors the backend records in dto/catalogue/ (BookDetailResponse, VariantResponse, ...).

export type AuthorRole = 'AUTHOR' | 'TRANSLATOR' | 'ILLUSTRATOR' | 'EDITOR';
export type FileFormat = 'EPUB' | 'PDF' | 'MP3' | 'M4B';

export interface Contributor {
  id: number;
  name: string;
  role: AuthorRole;
}

export interface Variant {
  id: number;
  sku: string;
  isbn: string | null;
  formatType: FormatType;
  coverPrice: number;
  salePrice: number;
  publisherName: string | null;
  publicationYear: number | null;
  pageCount: number | null;
  weightGrams: number | null;
  /** Unreserved stock; null for digital formats (always available). */
  availableQuantity: number | null;
  inStock: boolean;
  fileFormat: FileFormat | null;
  fileSizeBytes: number | null;
  drmProtected: boolean | null;
  hasSample: boolean;
}

export interface RatingSummary {
  avgRating: number;
  reviewCount: number;
  /** Keys "5".."1" (JSON object keys are strings). */
  countsByStar: Record<string, number>;
}

export interface BookDetail {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  coverImageUrl: string | null;
  language: string;
  /** Root category first, the book's own category last. */
  breadcrumb: Category[];
  contributors: Contributor[];
  /** Cheapest first. */
  variants: Variant[];
  rating: RatingSummary;
}

export interface Review {
  id: number;
  reviewerName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  verifiedPurchase: boolean;
}

export interface RelatedBooks {
  sameAuthor: BookSummary[];
  sameCategory: BookSummary[];
}
