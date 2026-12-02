import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react-native';
import { Text, YStack, XStack } from 'tamagui';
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
    <YStack
      pointerEvents="box-none"
      position="absolute"
      l={0}
      r={0}
      b={insets.bottom + TAB_BAR_ALLOWANCE}
      px={16}
      gap={8}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </YStack>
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
    // Slides up on arrival, down on leaving; the others close the gap smoothly.
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(180)}
      layout={LinearTransition.duration(180)}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        borderRadius: 10,
        backgroundColor: colors.charcoal,
        elevation: 6,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
      }}
    >
      <XStack items="center" gap={12} px={16} py={12}>
        <Icon size={18} color={warning ? colors.amber400 : colors.emerald400} />
        <Text flex={1} fontSize={14} color="paper">
          {toast.message}
        </Text>
        {action && (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
            <Text fontSize={14} fontWeight="700" color="accent">
              {action.label}
            </Text>
          </Pressable>
        )}
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={8}>
          <X size={16} color={colors.paper60} />
        </Pressable>
      </XStack>
    </Animated.View>
  );
}
