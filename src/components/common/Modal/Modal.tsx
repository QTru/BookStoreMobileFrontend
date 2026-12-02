import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { X } from 'lucide-react-native';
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

/** RN Modal with a title row and close button. The backdrop and the Android back button close it. */
export default function Modal({ open, title, description, onClose, children, variant = 'dialog' }: ModalProps) {
  const { height } = useWindowDimensions();
  const sheet = variant === 'sheet';

  return (
    <RNModal visible={open} transparent animationType={sheet ? 'slide' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: sheet ? 'flex-end' : 'center', padding: sheet ? 0 : 16 }}
      >
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay }}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: height * 0.85,
            backgroundColor: colors.white,
            borderRadius: 16,
            ...(sheet ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } : null),
          }}
        >
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 20, fontWeight: '700', color: colors.charcoal }}>
                  {title}
                </Text>
                {typeof description === 'string' ? (
                  <Text style={{ marginTop: 4, fontSize: 13, color: colors.charcoal60 }}>{description}</Text>
                ) : (
                  description
                )}
              </View>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
                <X size={22} color={colors.charcoal50} />
              </Pressable>
            </View>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}
