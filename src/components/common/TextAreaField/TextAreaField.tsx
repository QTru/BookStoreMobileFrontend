import { useState } from 'react';
import { TextInput } from 'react-native';
import { colors } from '@/styles/colors';
import { FieldShell, inputStyle, type FormFieldProps } from '../FormField/FormField';

interface TextAreaFieldProps extends Omit<FormFieldProps, 'password'> {
  /** Visible lines (default 4). */
  rows?: number;
}

/** Labelled multi-line input, styled and wired like FormField. */
export default function TextAreaField({ label, error, hint, optional, rows = 4, ...input }: TextAreaFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <FieldShell label={label} optional={optional} error={error} hint={hint}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.charcoal50}
        multiline
        textAlignVertical="top"
        numberOfLines={rows}
        {...input}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[inputStyle(error, focused), { minHeight: rows * 22 + 24 }]}
      />
    </FieldShell>
  );
}
