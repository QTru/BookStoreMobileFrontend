import { useState } from 'react';
import * as Sharing from 'expo-sharing';
import { Download } from 'lucide-react-native';
import { Text, YStack } from 'tamagui';
import Button from '@/components/common/Button/Button';
import Modal from '@/components/common/Modal/Modal';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { selectToken, selectUser } from '@/features/auth/authSlice';
import { baseApi } from '@/services/baseApi';
import { toApiError } from '@/services/api';
import { formatFileSize } from '@/features/book-detail/bookDetailLabels';
import type { LibraryItem } from '@/types/library.types';
import { cacheName, fetchFile, libraryDownloadPath, type FetchProgress } from '../../services/libraryFiles';
import { colors } from '@/styles/colors';

/**
 * Saves the book to the device: downloads the file (with progress), then opens the system share sheet so
 * the customer can save it to Files / Drive or open it in another app. The first download ends the refund
 * option, so the customer is asked before it happens (not again for a book already downloaded).
 */
export default function DownloadButton({ item }: { item: LibraryItem }) {
  const dispatch = useAppDispatch();
  const token = useAppSelector(selectToken);
  const user = useAppSelector(selectUser);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<FetchProgress | null>(null);

  const run = async () => {
    setBusy(true);
    setProgress(null);
    try {
      const file = await fetchFile(libraryDownloadPath(item.variantId), {
        token,
        fileName: cacheName('download', item.variantId, user?.id, item.fileFormat),
        onProgress: setProgress,
      });
      setAsking(false);
      // The server counted it: refresh "downloaded".
      dispatch(baseApi.util.invalidateTags(['Library']));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: item.fileFormat === 'PDF' ? 'application/pdf' : undefined,
          UTI: item.fileFormat === 'PDF' ? 'com.adobe.pdf' : undefined,
          dialogTitle: item.title,
        });
      } else {
        dispatch(showToast({ message: 'Downloaded, but this device cannot open the share sheet.', tone: 'warning' }));
      }
    } catch (error) {
      setAsking(false);
      dispatch(showToast({ message: toApiError(error).message || 'The download failed', tone: 'warning' }));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const percent =
    progress && progress.totalBytes > 0 ? Math.round((progress.bytesWritten / progress.totalBytes) * 100) : null;
  const label = busy
    ? percent !== null
      ? `Downloading ${percent}%`
      : progress
        ? `Downloading ${formatFileSize(progress.bytesWritten)}`
        : 'Downloading…'
    : 'Download';

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        loading={busy}
        disabled={busy}
        icon={<Download size={16} color={colors.charcoal} />}
        onPress={() => (item.downloaded ? void run() : setAsking(true))}
      >
        {label}
      </Button>
      <Modal open={asking} title="Download this book?" onClose={() => !busy && setAsking(false)}>
        <Text lineHeight={1.43} fontSize={14} color="charcoal70" text="left">
          Once you download{' '}
          <Text fontWeight="700" color="charcoal70">
            {item.title}
          </Text>
          , it can no longer be refunded. You can still read it online as often as you like.
        </Text>
        <YStack mt={20} gap={8}>
          <Button fullWidth loading={busy} disabled={busy} onPress={() => void run()}>
            {busy ? label : 'Download anyway'}
          </Button>
          <Button fullWidth variant="outline" disabled={busy} onPress={() => setAsking(false)}>
            Cancel
          </Button>
        </YStack>
      </Modal>
    </>
  );
}
