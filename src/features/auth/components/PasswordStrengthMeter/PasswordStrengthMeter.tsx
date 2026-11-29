import { Text, View, XStack } from 'tamagui';
import { passwordStrength } from '../../authValidation';

const STRENGTH = [
  { label: '', bar: 'charcoal10' },
  { label: 'Weak', bar: 'red400' },
  { label: 'Fair', bar: 'amber500' },
  { label: 'Good', bar: 'emerald500' },
  { label: 'Strong', bar: 'forest' },
] as const;

/** Four-segment bar under a new-password field (sign-up, change password). */
export default function PasswordStrengthMeter({ password }: { password: string }) {
  const strength = passwordStrength(password);
  return (
    <XStack items="center" gap={8}>
      <XStack flex={1} gap={4} aria-hidden>
        {[1, 2, 3, 4].map((level) => (
          <View key={level} flex={1} h={4} rounded={2} bg={strength >= level ? STRENGTH[strength]!.bar : 'charcoal10'} />
        ))}
      </XStack>
      <Text w={130} text="right" fontSize={12} color="charcoal60">
        {strength > 0 ? `${STRENGTH[strength]!.label} password` : '8–64 characters'}
      </Text>
    </XStack>
  );
}
