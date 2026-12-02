import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL } from '@/config/env';
import { ApiError, serializeParams, type QueryValue } from '@/services/api';

const MIME: Record<string, { mimeType: string; UTI?: string }> = {
  xlsx: { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', UTI: 'org.openxmlformats.spreadsheetml.sheet' },
  pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
};

const safeName = (name: string) => name.replace(/[\\/:*?"<>|]/g, '-').trim() || 'download';

/** expo-file-system rejects non-2xx answers with a message that carries the HTTP status; turn it into an ApiError. */
function failure(error: unknown): ApiError {
  const text = error instanceof Error ? error.message : '';
  const status = Number(/\b([45]\d{2})\b/.exec(text)?.[1] ?? 0);
  if (status === 401 || status === 403) return new ApiError('You are not allowed to download this file.', status);
  if (status === 404) return new ApiError('The file was not found.', status);
  if (status >= 400) return new ApiError('The server could not create the file.', status);
  return new ApiError('Cannot reach the server. Check your connection and try again.', 0);
}

/**
 * Downloads a file from an admin endpoint (an Excel export, a receipt PDF) with the signed-in admin's token into the
 * app cache and returns it. `params` are the screen's own filters so an export holds what the list shows.
 * `fileName` must include the extension (e.g. `orders-2026-11-25.xlsx`): the web took the name from the server's
 * Content-Disposition header, expo-file-system cannot read response headers when saving to a given file.
 * Throws ApiError (status 0 = server unreachable).
 */
export async function fetchAdminFile(token: string | null, url: string, params: Record<string, QueryValue>, fileName: string): Promise<File> {
  const folder = new Directory(Paths.cache, 'admin-exports');
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  const file = new File(folder, safeName(fileName));
  const query = serializeParams(params);
  try {
    await File.downloadFileAsync(`${API_BASE_URL}${url}${query ? `?${query}` : ''}`, file, {
      headers: { Accept: '*/*', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      idempotent: true,
    });
  } catch (error) {
    throw failure(error);
  }
  if (!file.exists || file.size === 0) throw new ApiError('The file could not be created.', 0);
  return file;
}

/** Downloads the file (see fetchAdminFile) and opens the share sheet so it can be saved or sent to another app. */
export async function downloadFile(token: string | null, url: string, params: Record<string, QueryValue>, fileName: string): Promise<void> {
  const file = await fetchAdminFile(token, url, params, fileName);
  if (!(await Sharing.isAvailableAsync())) throw new ApiError('This device cannot open the share sheet.', 0);
  const type = MIME[fileName.split('.').pop()?.toLowerCase() ?? ''];
  await Sharing.shareAsync(file.uri, { mimeType: type?.mimeType, UTI: type?.UTI, dialogTitle: fileName });
}
