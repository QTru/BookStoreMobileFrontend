import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Text, View, XStack, YStack } from 'tamagui';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface ModalProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** 'dialog' (default): centred card. 'sheet': bottom sheet (use for pickers, filters, long forms). */
  variant?: 'dialog' | 'sheet';
}

const EXIT_MS = 220;

/**
 * RN Modal with a title row and close button. The backdrop fades and the panel slides (sheet) or fades
 * (dialog) with Reanimated, in and out. The backdrop and the Android back button close it.
 */
export default function Modal({ open, title, description, onClose, children, variant = 'dialog' }: ModalProps) {
  const { height } = useWindowDimensions();
  const sheet = variant === 'sheet';

  // The native modal stays mounted a moment after `open` turns false so the exit animation can play.
  const [gone, setGone] = useState(!open);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setGone(false);
  }
  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setGone(true), EXIT_MS);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <RNModal visible={open || !gone} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {open && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: sheet ? 'flex-end' : 'center', padding: sheet ? 0 : 16 }}
        >
          <Animated.View
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(EXIT_MS)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay }}
          >
            <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1 }} />
          </Animated.View>
          <Animated.View
            accessibilityViewIsModal
            entering={sheet ? SlideInDown.duration(260) : FadeInDown.duration(200)}
            exiting={sheet ? SlideOutDown.duration(EXIT_MS) : FadeOutDown.duration(EXIT_MS)}
            style={{
              maxHeight: height * 0.85,
              backgroundColor: colors.white,
              borderRadius: 16,
              ...(sheet ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } : null),
            }}
          >
            <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
              <XStack items="flex-start" gap={12}>
                <YStack flex={1}>
                  <Text role="heading" style={{ fontFamily: serifFont }} fontSize={20} fontWeight="700" color="charcoal">
                    {title}
                  </Text>
                  {typeof description === 'string' ? (
                    <Text mt={4} fontSize={13} color="charcoal60">
                      {description}
                    </Text>
                  ) : (
                    description
                  )}
                </YStack>
                <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
                  <X size={22} color={colors.charcoal50} />
                </Pressable>
              </XStack>
              <View>{children}</View>
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      )}
    </RNModal>
  );
}
