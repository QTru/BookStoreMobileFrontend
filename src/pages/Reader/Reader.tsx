import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { File } from 'expo-file-system';
import { ArrowLeft, BookX } from 'lucide-react-native';
import { useAppSelector } from '@/store/hooks';
import { selectToken, selectUser } from '@/features/auth/authSlice';
import Protected from '@/features/auth/components/Protected/Protected';
import PdfReader from '@/features/library/components/PdfReader/PdfReader';
import { useGetLibraryQuery, useSaveReadingProgressMutation } from '@/features/library/services/libraryApi';
import { cacheName, fetchFile, libraryContentPath, samplePath, type FetchProgress } from '@/features/library/services/libraryFiles';
import { formatFileSize } from '@/features/book-detail/bookDetailLabels';
import { toApiError } from '@/services/api';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import Badge from '@/components/common/Badge/Badge';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

const SAVE_DELAY_MS = 1500;

/**
 * The mobile reader. "library": the signed-in customer's own copy (guests are sent to log in), which
 * remembers where they stopped. "sample": the free sample, open to everyone, never saved as reading.
 * The sample screen is told which book it came from through the `title` and `slug` route params.
 */
export default function Reader({ mode }: { mode: 'library' | 'sample' }) {
  if (mode === 'sample') return <ReaderContent mode="sample" />;
  return (
    <Protected>
      <ReaderContent mode="library" />
    </Protected>
  );
}

function ReaderContent({ mode }: { mode: 'library' | 'sample' }) {
  const params = useLocalSearchParams<{ variantId: string; title?: string; slug?: string }>();
  const variantId = Number(params.variantId);
  const sample = mode === 'sample';
  const token = useAppSelector(selectToken);
  const user = useAppSelector(selectUser);

  // The library entry names the book and says where to reopen it.
  const { data: library, isLoading: libraryLoading } = useGetLibraryQuery(user?.id ?? 0, { skip: sample || !user });
  const item = library?.find((i) => i.variantId === variantId);

  const [file, setFile] = useState<File | null>(null);
  const [failure, setError] = useState<string | null>(null);
  const error = Number.isInteger(variantId) ? failure : 'This book could not be found.';
  const [progress, setProgress] = useState<FetchProgress | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saveProgress] = useSaveReadingProgressMutation();

  const retry = () => {
    setError(null);
    setProgress(null);
    setAttempt((n) => n + 1);
  };

  // Download the file into the cache. A sample needs no token.
  useEffect(() => {
    if (!Number.isInteger(variantId)) return;
    const controller = new AbortController();
    fetchFile(sample ? samplePath(variantId) : libraryContentPath(variantId), {
      token: sample ? null : token,
      fileName: cacheName(sample ? 'sample' : 'content', variantId, sample ? null : user?.id),
      onProgress: setProgress,
      signal: controller.signal,
    })
      .then((downloaded) => {
        if (!controller.signal.aborted) setFile(downloaded);
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(toApiError(failure).message || 'Could not load the book.');
      });
    return () => controller.abort();
  }, [variantId, sample, token, user?.id, attempt]);

  // Where the reader is, saved a moment after the last page change and when leaving.
  const latest = useRef<{ page: number; total: number } | null>(null);
  const saved = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const current = latest.current;
    if (sample || !current || saved.current === current.page) return;
    saved.current = current.page;
    void saveProgress({
      variantId,
      percent: Math.round((current.page / current.total) * 10000) / 100,
      position: String(current.page),
    });
  }, [sample, saveProgress, variantId]);
  const onPageChange = useCallback(
    (page: number, total: number) => {
      latest.current = { page, total };
      if (saved.current === null) saved.current = page; // opening is not reading
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );
  useEffect(() => flush, [flush]);

  const title = sample ? (params.title ?? 'Sample') : (item?.title ?? 'Reading');
  const slug = params.slug;
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace((sample ? (slug ? `/books/${slug}` : '/catalogue') : '/library') as never);
  };
  const backLabel = sample ? 'Back to the book' : 'My library';
  const waitingForLibrary = !sample && libraryLoading;

  return (
    <Screen scroll={false} gap={12}>
      <Pressable onPress={goBack} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
        <ArrowLeft size={16} color={colors.charcoal60} />
        <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{backLabel}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <Text
          numberOfLines={2}
          accessibilityRole="header"
          style={{ flexShrink: 1, fontFamily: serifFont, fontSize: 22, fontWeight: '700', color: colors.charcoal }}
        >
          {title}
        </Text>
        {sample && <Badge tone="accent">Free sample</Badge>}
      </View>
      {sample && slug ? (
        <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
          Enjoying it?{' '}
          <Text
            onPress={() => router.push(`/books/${slug}` as never)}
            style={{ fontWeight: '700', color: colors.accent }}
          >
            Get the full book
          </Text>
        </Text>
      ) : null}

      <View style={{ flex: 1 }}>
        {error ? (
          <View
            style={{
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 16,
              paddingVertical: 40,
              borderRadius: 8,
              backgroundColor: colors.white,
              borderWidth: 1,
              borderColor: colors.charcoal10,
            }}
          >
            <BookX size={40} color={colors.charcoal20} />
            <Text accessibilityRole="alert" style={{ fontWeight: '600', textAlign: 'center', color: colors.charcoal }}>
              {error}
            </Text>
            <View style={{ gap: 8, alignSelf: 'stretch' }}>
              <Button fullWidth onPress={retry}>
                Try again
              </Button>
              <Button fullWidth variant="outline" onPress={goBack}>
                {backLabel}
              </Button>
            </View>
          </View>
        ) : file === null || waitingForLibrary ? (
          <View style={{ gap: 10 }} accessibilityLabel="Loading the book">
            <Skeleton height={280} radius={8} />
            <Text style={{ textAlign: 'center', fontSize: 13, color: colors.charcoal60 }}>
              {progress
                ? progress.totalBytes > 0
                  ? `Loading ${Math.round((progress.bytesWritten / progress.totalBytes) * 100)}%`
                  : `Loading ${formatFileSize(progress.bytesWritten)}`
                : 'Loading the book…'}
            </Text>
          </View>
        ) : (
          <PdfReader
            file={file}
            initialPage={sample ? 1 : Number(item?.lastPosition) || 1}
            onPageChange={onPageChange}
          />
        )}
      </View>
    </Screen>
  );
}
