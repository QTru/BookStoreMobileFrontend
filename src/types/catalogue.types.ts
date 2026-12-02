// Mirrors the backend enum models/enums/FormatType.java.
export type FormatType = 'PAPERBACK' | 'HARDCOVER' | 'EBOOK' | 'AUDIOBOOK';

export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'title' | 'bestselling' | 'discount';

export interface Category {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
}

export interface FacetOption {
  id: number;
  name: string;
}

export interface CatalogueFacets {
  publishers: FacetOption[];
  authors: FacetOption[];
  languages: string[];
}

/** A category in the filter options; bookCount includes all of its subcategories. */
export interface CategoryOption extends Category {
  bookCount: number;
}

/** Response of GET /api/catalogue/filters. */
export interface CatalogueFilters extends CatalogueFacets {
  categories: CategoryOption[];
}

/**
 * One title (books row) with its ACTIVE variants rolled up for the card.
 * Mirrors the backend record dto/catalogue/BookSummaryResponse.java.
 */
export interface BookSummary {
  id: number;
  title: string;
  slug: string;
  coverImageUrl: string | null;
  authors: string[];
  categoryId: number;
  language: string;
  minSalePrice: number;
  minCoverPrice: number;
  /** True when the variants are sold at different prices ("From ..."). */
  hasPriceRange: boolean;
  formats: FormatType[];
  avgRating: number;
  reviewCount: number;
  inStock: boolean;
  createdAt: string;
}

export interface CatalogueQuery {
  q: string;
  categoryIds: number[];
  minPrice: number | null;
  maxPrice: number | null;
  formats: FormatType[];
  publisherIds: number[];
  authorIds: number[];
  inStockOnly: boolean;
  /** Only books whose card shows a discount. */
  onSaleOnly: boolean;
  language: string | null;
  sort: SortOption;
  /** 1-based, as shown in the URL. */
  page: number;
  size: number;
}

/** Same shape as Spring Data's Page JSON (number is 0-based). */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
