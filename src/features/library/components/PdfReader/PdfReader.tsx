import { useCallback, type ComponentType, type Ref, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { WebView as NativeWebView, type WebView as WebViewHandle, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import type { File } from 'expo-file-system';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react-native';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import { colors } from '@/styles/colors';
import { PDF_VIEWER_HTML } from './pdfViewerHtml';

// react-native-webview's class typings clash with @types/react 19 in JSX; this is the same component.
const WebView = NativeWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;

const ZOOMS = [0.6, 0.8, 1, 1.25, 1.5, 2];

interface PdfReaderProps {
  /** The downloaded PDF (a file in the cache). */
  file: File;
  /** 1-based page to open at (clamped to the document). */
  initialPage?: number;
  /** Called after every page change (and once when the document opens). */
  onPageChange?: (page: number, total: number) => void;
}

function IconButton({ onPress, disabled, label, children }: { onPress: () => void; disabled?: boolean; label: string; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={{
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: colors.charcoal20,
        backgroundColor: colors.white,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {children}
    </Pressable>
  );
}

/**
 * One-page-at-a-time PDF reader: the file is read from the cache and drawn by pdf.js inside a WebView
 * (see pdfViewerHtml.ts); the toolbar (previous / next, page box, zoom) is native and drives it.
 */
export default function PdfReader({ file, initialPage = 1, onPageChange }: PdfReaderProps) {
  const web = useRef<WebViewHandle>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [webLoaded, setWebLoaded] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageText, setPageText] = useState('1');
  const [zoomIndex, setZoomIndex] = useState(2);
  const [error, setError] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(true);
  const initialPageRef = useRef(initialPage);
  const onPageChangeRef = useRef(onPageChange);
  const sent = useRef(false);
  useEffect(() => {
    onPageChangeRef.current = onPageChange;
  }, [onPageChange]);

  useEffect(() => {
    let cancelled = false;
    file
      .base64()
      .then((value) => {
        if (!cancelled) setBase64(value);
      })
      .catch(() => {
        if (!cancelled) setError('The downloaded file could not be read.');
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  // Hand the file to the page once both are ready.
  useEffect(() => {
    if (!base64 || !webLoaded || sent.current) return;
    sent.current = true;
    web.current?.injectJavaScript(`window.loadPdf(${JSON.stringify(base64)}, ${initialPageRef.current}); true;`);
  }, [base64, webLoaded]);

  const run = (script: string) => web.current?.injectJavaScript(`${script}; true;`);

  const goTo = useCallback(
    (next: number) => {
      if (total === 0) return;
      const target = Math.min(Math.max(1, next), total);
      setPage(target);
      setPageText(String(target));
      setDrawing(true);
      onPageChangeRef.current?.(target, total);
      web.current?.injectJavaScript(`window.goTo(${target}); true;`);
    },
    [total],
  );

  const changeZoom = (index: number) => {
    setZoomIndex(index);
    setDrawing(true);
    run(`window.setZoom(${ZOOMS[index]})`);
  };

  const onMessage = (event: WebViewMessageEvent) => {
    let message: { type: string; page?: number; total?: number; message?: string };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (message.type === 'ready') {
      setTotal(message.total ?? 0);
      setPage(message.page ?? 1);
      setPageText(String(message.page ?? 1));
      onPageChangeRef.current?.(message.page ?? 1, message.total ?? 0);
    } else if (message.type === 'rendered') {
      setDrawing(false);
    } else if (message.type === 'error') {
      setError(message.message ?? 'This file could not be shown.');
    }
  };

  if (error) return <ErrorBanner message={error} />;

  const ready = total > 0;
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: 8,
          borderRadius: 8,
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.charcoal10,
        }}
      >
        <IconButton label="Previous page" onPress={() => goTo(page - 1)} disabled={!ready || page <= 1}>
          <ChevronLeft size={18} color={colors.charcoal} />
        </IconButton>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TextInput
            accessibilityLabel="Page"
            value={pageText}
            onChangeText={setPageText}
            editable={ready}
            keyboardType="number-pad"
            returnKeyType="go"
            onSubmitEditing={() => {
              const typed = Number(pageText);
              if (Number.isFinite(typed)) goTo(Math.round(typed));
              else setPageText(String(page));
            }}
            onBlur={() => setPageText(String(page))}
            style={{
              width: 52,
              height: 40,
              textAlign: 'center',
              borderRadius: 6,
              borderWidth: 1,
              borderColor: colors.charcoal20,
              backgroundColor: colors.white,
              color: colors.charcoal,
            }}
          />
          <Text style={{ color: colors.charcoal60 }}>/ {total || '…'}</Text>
        </View>
        <IconButton label="Next page" onPress={() => goTo(page + 1)} disabled={!ready || page >= total}>
          <ChevronRight size={18} color={colors.charcoal} />
        </IconButton>
        <View style={{ width: 8 }} />
        <IconButton label="Zoom out" onPress={() => changeZoom(zoomIndex - 1)} disabled={!ready || zoomIndex === 0}>
          <ZoomOut size={18} color={colors.charcoal} />
        </IconButton>
        <Text style={{ width: 44, textAlign: 'center', fontSize: 13, color: colors.charcoal70 }}>
          {Math.round(ZOOMS[zoomIndex]! * 100)}%
        </Text>
        <IconButton
          label="Zoom in"
          onPress={() => changeZoom(zoomIndex + 1)}
          disabled={!ready || zoomIndex === ZOOMS.length - 1}
        >
          <ZoomIn size={18} color={colors.charcoal} />
        </IconButton>
      </View>

      <View style={{ flex: 1, minHeight: 360, overflow: 'hidden', borderRadius: 8, backgroundColor: colors.charcoal10 }}>
        <WebView
          ref={web}
          source={{ html: PDF_VIEWER_HTML }}
          originWhitelist={['*']}
          javaScriptEnabled
          onLoadEnd={() => setWebLoaded(true)}
          onMessage={onMessage}
          onError={() => setError('The reader could not be loaded.')}
          style={{ flex: 1, backgroundColor: 'transparent' }}
        />
        {(!ready || drawing) && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10, padding: 6, borderRadius: 16, backgroundColor: colors.white }}>
            <ActivityIndicator size="small" color={colors.accent} />
          </View>
        )}
      </View>
    </View>
  );
}
