import type { FileFormat } from '@/types/bookDetail.types';
import type { FormatType } from '@/types/catalogue.types';

/** Mirrors the backend record dto/library/LibraryItemResponse.java. */
export interface LibraryItem {
  variantId: number;
  slug: string;
  title: string;
  coverImageUrl: string | null;
  formatType: FormatType;
  fileFormat: FileFormat;
  fileSizeBytes: number | null;
  /** The file opens in the web reader (PDF for now). */
  canReadOnline: boolean;
  /** The file may be downloaded; the first download ends the refund option. */
  allowDownload: boolean;
  downloaded: boolean;
  /** Furthest point reached in the main content, 0-100. */
  progressPercent: number;
  /** Page number to reopen at, null when never opened. */
  lastPosition: string | null;
  lastReadAt: string | null;
  grantedAt: string;
}
