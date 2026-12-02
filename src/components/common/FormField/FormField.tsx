import { useState, type ReactNode } from 'react';
import { Pressable, TextInput, type TextInputProps } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { Text, View, YStack } from 'tamagui';
import { colors } from '@/styles/colors';

export interface FormFieldProps extends Omit<TextInputProps, 'style' | 'secureTextEntry'> {
  label: string;
  error?: string | null;
  /** Shown under the field when there is no error. */
  hint?: ReactNode;
  /** Optional fields get a quiet "(optional)" after the label. */
  optional?: boolean;
  /** Password field with a show / hide toggle (replaces web `type="password"`). */
  password?: boolean;
}

/** Label above, error / hint below. Shared by FormField, TextAreaField and SelectField. */
export function FieldShell({
  label,
  optional,
  error,
  hint,
  children,
}: Pick<FormFieldProps, 'label' | 'optional' | 'error' | 'hint'> & { children: ReactNode }) {
  return (
    <YStack gap={4}>
      <Text fontSize={14} fontWeight="600" color="charcoal">
        {label}
        {optional && (
          <Text fontWeight="400" color="charcoal50">
            {' '}
            (optional)
          </Text>
        )}
      </Text>
      {children}
      {error ? (
        <Text role="alert" fontSize={12} color="red600">
          {error}
        </Text>
      ) : hint ? (
        typeof hint === 'string' ? (
          <Text fontSize={12} color="charcoal60">
            {hint}
          </Text>
        ) : (
          <View>{hint}</View>
        )
      ) : null}
    </YStack>
  );
}

export const inputStyle = (error?: string | null, focused = false) =>
  ({
    borderWidth: focused ? 2 : 1,
    borderColor: error ? colors.red400 : focused ? colors.accent : colors.charcoal20,
    borderRadius: 8,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.charcoal,
  }) as const;

/** Labelled input with its error message. Use `password` for password fields, `keyboardType` for email / phone. */
export default function FormField({ label, error, hint, optional, password = false, ...input }: FormFieldProps) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <FieldShell label={label} optional={optional} error={error} hint={hint}>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.charcoal50}
          autoCapitalize={password || input.keyboardType === 'email-address' ? 'none' : undefined}
          autoCorrect={password || input.keyboardType === 'email-address' ? false : undefined}
          {...input}
          secureTextEntry={password && !visible}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[inputStyle(error, focused), password ? { paddingRight: 44 } : null]}
        />
        {password && (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            hitSlop={8}
            style={{ position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', padding: 6 }}
          >
            {visible ? <EyeOff size={18} color={colors.charcoal50} /> : <Eye size={18} color={colors.charcoal50} />}
          </Pressable>
        )}
      </View>
    </FieldShell>
  );
}
