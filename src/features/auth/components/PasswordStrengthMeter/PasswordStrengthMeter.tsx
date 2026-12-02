import { Text, View } from 'react-native';
import { colors } from '@/styles/colors';
import { passwordStrength } from '../../authValidation';

const STRENGTH = [
  { label: '', bar: colors.charcoal10 },
  { label: 'Weak', bar: colors.red400 },
  { label: 'Fair', bar: colors.amber500 },
  { label: 'Good', bar: colors.emerald500 },
  { label: 'Strong', bar: colors.forest },
];

/** Four-segment bar under a new-password field (sign-up, change password). */
export default function PasswordStrengthMeter({ password }: { password: string }) {
  const strength = passwordStrength(password);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1, flexDirection: 'row', gap: 4 }} accessibilityElementsHidden>
        {[1, 2, 3, 4].map((level) => (
          <View
            key={level}
            style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: strength >= level ? STRENGTH[strength]!.bar : colors.charcoal10 }}
          />
        ))}
      </View>
      <Text style={{ width: 130, textAlign: 'right', fontSize: 12, color: colors.charcoal60 }}>
        {strength > 0 ? `${STRENGTH[strength]!.label} password` : '8–64 characters'}
      </Text>
    </View>
  );
}
