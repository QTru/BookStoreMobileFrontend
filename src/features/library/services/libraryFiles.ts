import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { API_BASE_URL } from '@/config/env';
import { ApiError } from '@/services/api';

// Digital book files are not JSON: they are downloaded with expo-file-system (token in the
// Authorization header) into the app's cache, then shown in the reader or shared from there.

export const libraryContentPath = (variantId: number) => `/api/accounts/me/library/${variantId}/content`;
export const libraryDownloadPath = (variantId: number) => `/api/accounts/me/library/${variantId}/download`;
export const samplePath = (variantId: number) => `/api/catalogue/variants/${variantId}/sample`;

/** "Title.pdf": the name the file is saved under. */
export const downloadFileName = (title: string, format: string) =>
  `${title.replace(/[\\/:*?"<>|]/g, ' ').trim()}.${format.toLowerCase()}`;

export interface FetchProgress {
  bytesWritten: number;
  /** 0 when the server did not announce the size. */
  totalBytes: number;
}

interface FetchFileOptions {
  /** Bearer token; leave out (null) for the public sample. */
  token: string | null;
  /** Name inside the cache folder (without a path). */
  fileName: string;
  onProgress?: (progress: FetchProgress) => void;
  signal?: AbortSignal;
}

/** Reads an error body (Spring ProblemDetail) left in the downloaded file, then removes the file. */
async function failureFrom(file: File): Promise<ApiError> {
  let message = 'The file could not be downloaded.';
  let status = 0;
  let parameter: string | undefined;
  try {
    const problem = JSON.parse(await file.text()) as { detail?: string; status?: number; parameter?: string };
    message = problem.detail ?? message;
    status = problem.status ?? 0;
    parameter = problem.parameter;
  } catch {
    // not JSON: keep the generic message
  }
  try {
    file.delete();
  } catch {
    // ignore
  }
  return new ApiError(message, status, parameter);
}

/** True when the file is not the book but an error body (PDFs start with %PDF-, error bodies with a JSON "{"). */
async function isErrorBody(file: File): Promise<boolean> {
  try {
    const handle = file.open(FileMode.ReadOnly);
    try {
      const head = handle.readBytesSync(5);
      return head[0] === 0x7b || (file.name.endsWith('.pdf') && String.fromCharCode(...head) !== '%PDF-');
    } finally {
      handle.close();
    }
  } catch {
    return false;
  }
}

/**
 * Downloads the file at this API path into the cache and returns it. Throws ApiError (with the
 * backend's message when it sent one, status 0 for network failures).
 */
export async function fetchFile(path: string, { token, fileName, onProgress, signal }: FetchFileOptions): Promise<File> {
  const folder = new Directory(Paths.cache, 'library');
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  const file = new File(folder, fileName);
  try {
    await File.downloadFileAsync(`${API_BASE_URL}${path}`, file, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      idempotent: true,
      onProgress,
      signal,
    });
  } catch (error) {
    if ((error as { name?: string }).name === 'AbortError') throw error;
    // Some platforms leave the error body in the file, others throw: handle both.
    if (file.exists && (await isErrorBody(file))) throw await failureFrom(file);
    throw new ApiError(
      error instanceof Error && error.message ? 'Cannot download the file. Check your connection and try again.' : 'The file could not be downloaded.',
      0,
    );
  }
  if (!file.exists || file.size === 0) throw new ApiError('The file could not be downloaded.', 0);
  if (await isErrorBody(file)) throw await failureFrom(file);
  return file;
}

/** Cache file name for a library/sample file, so a user never reads another user's cached copy. */
export const cacheName = (
  kind: 'content' | 'download' | 'sample',
  variantId: number,
  userId?: number | null,
  extension = 'pdf',
) => `${kind}-${userId ?? 'guest'}-${variantId}.${extension.toLowerCase()}`;
