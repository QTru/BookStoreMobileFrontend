import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { QueryValue } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { buttonClass } from '@/features/admin/adminStyles';
import { downloadFile } from '@/features/admin/download';

/**
 * Downloads a file from the server: a list's Excel export (`params` are the screen's current filters and sort, so
 * the file holds everything that matches them, not just the page on screen) or a document such as a receipt PDF.
 */
export default function ExportButton({
  url,
  params = {},
  fileName,
  label = 'Export Excel',
  disabled = false,
}: {
  url: string;
  params?: Record<string, QueryValue>;
  /** Used only when the server names no file. */
  fileName: string;
  label?: string;
  disabled?: boolean;
}) {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await downloadFile(token, url, params, fileName);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'The file could not be created.';
      dispatch(showToast({ tone: 'warning', message: `Export failed: ${message}` }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" onClick={run} disabled={busy || disabled} className={buttonClass.secondary}>
      {busy ? (
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      ) : (
        <Download size={16} aria-hidden="true" />
      )}
      {busy ? 'Preparing…' : label}
    </button>
  );
}
