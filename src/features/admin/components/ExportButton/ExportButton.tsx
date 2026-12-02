import { useState } from 'react';
import { Download } from 'lucide-react-native';
import type { QueryValue } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import Button, { type ButtonVariant } from '@/components/common/Button/Button';
import { downloadFile } from '@/features/admin/download';
import { colors } from '@/styles/colors';

/**
 * Downloads a file from the server and opens the share sheet: a list's Excel export (`params` are the screen's
 * current filters and sort, so the file holds everything that matches them, not just the page on screen) or a
 * document such as a receipt PDF.
 */
export default function ExportButton({
  url,
  params = {},
  fileName,
  label = 'Export Excel',
  disabled = false,
  variant = 'outline',
  size = 'md',
}: {
  /** API path, e.g. '/api/admin/orders/export'. */
  url: string;
  params?: Record<string, QueryValue>;
  /** Saved under this name, with extension (e.g. `orders-2026-11-25.xlsx`). */
  fileName: string;
  label?: string;
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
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
    <Button
      variant={variant}
      size={size}
      onPress={() => void run()}
      loading={busy}
      disabled={disabled}
      icon={<Download size={16} color={colors.charcoal} />}
    >
      {busy ? 'Preparing…' : label}
    </Button>
  );
}
