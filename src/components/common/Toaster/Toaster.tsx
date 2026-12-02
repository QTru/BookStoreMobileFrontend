import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { dismissToast, selectToasts, type Toast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';

const AUTO_HIDE_MS = 4000;
/** Keeps toasts above the tab bar. */
const TAB_BAR_ALLOWANCE = 64;

/** Short messages above the tab bar (e.g. "Added to cart · View cart", "Removed · Undo"). Mounted once in the root layout. */
export default function Toaster() {
  const toasts = useAppSelector(selectToasts);
  const insets = useSafeAreaInsets();
  if (toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + TAB_BAR_ALLOWANCE, paddingHorizontal: 16, gap: 8 }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </View>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  const close = () => dispatch(dismissToast(toast.id));

  useEffect(() => {
    const timer = setTimeout(() => dispatch(dismissToast(toast.id)), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  const warning = toast.tone === 'warning';
  const Icon = warning ? AlertTriangle : CheckCircle2;
  const { action } = toast;

  const onAction = () => {
    if (!action) return;
    if ('to' in action) router.push(action.to as never);
    else dispatch(action.dispatch);
    close();
  };

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderRadius: 10,
        backgroundColor: colors.charcoal,
        paddingHorizontal: 16,
        paddingVertical: 12,
        elevation: 6,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
      }}
    >
      <Icon size={18} color={warning ? colors.amber400 : colors.emerald400} />
      <Text style={{ flex: 1, fontSize: 14, color: colors.paper }}>{toast.message}</Text>
      {action && (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.accent }}>{action.label}</Text>
        </Pressable>
      )}
      <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8}>
        <X size={16} color={colors.paper60} />
      </Pressable>
    </View>
  );
}
