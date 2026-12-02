import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useAppSelector } from '@/store/hooks';
import { safeRedirect } from '@/utils/safeRedirect';
import { toQueryError } from '@/services/axiosBaseQuery';
import { selectIsLoggedIn } from '@/features/auth/authSlice';
import { useRegisterMutation } from '@/features/auth/services/authApi';
import { validateEmail, validateFullName, validateNewPassword, validatePhone } from '@/features/auth/authValidation';
import AuthLayout from '@/features/auth/components/AuthLayout/AuthLayout';
import PasswordStrengthMeter from '@/features/auth/components/PasswordStrengthMeter/PasswordStrengthMeter';
import FormField from '@/components/common/FormField/FormField';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import { colors } from '@/styles/colors';

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirm';
type Errors = Partial<Record<Field, string | null>>;

export default function Register() {
  const params = useLocalSearchParams<{ redirect?: string }>();
  const redirect = safeRedirect(params.redirect);
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const [register, { isLoading, error: mutationError }] = useRegisterMutation();
  const error = toQueryError(mutationError);

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errors>({});

  // Signing up also signs in: once the session exists, continue to where the user was heading.
  useEffect(() => {
    if (isLoggedIn) router.replace(redirect as never);
  }, [isLoggedIn, redirect]);

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: null }));
  };

  const handleSubmit = () => {
    const next: Errors = {
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validateNewPassword(form.password),
      confirm: form.confirm === form.password ? null : 'Passwords do not match',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    void register({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      password: form.password,
    });
  };

  // 409 / 400 from the server name the field ("parameter"): show the message there.
  const serverField = (error?.parameter ?? null) as Field | null;
  const fieldError = (field: Field) => errors[field] ?? (serverField === field ? error?.message : null);
  const bannerError = error && !(serverField && serverField in form) ? error.message : null;
  const loginLink = `/login${params.redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;

  return (
    <AuthLayout
      title="Create your account"
      subtitle={
        <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
          Already have one?{' '}
          <Link href={loginLink as never} replace style={{ fontWeight: '600', color: colors.accent }}>
            Log in
          </Link>
        </Text>
      }
    >
      {bannerError && <ErrorBanner message={bannerError} />}

      <FormField label="Full name" autoComplete="name" textContentType="name" value={form.fullName} onChangeText={set('fullName')} error={fieldError('fullName')} />
      <FormField
        label="Email"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        value={form.email}
        onChangeText={set('email')}
        error={fieldError('email')}
      />
      <FormField
        label="Phone"
        optional
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        value={form.phone}
        onChangeText={set('phone')}
        error={fieldError('phone')}
      />
      <FormField
        label="Password"
        password
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.password}
        onChangeText={set('password')}
        error={fieldError('password')}
        hint={<PasswordStrengthMeter password={form.password} />}
      />
      <FormField
        label="Confirm password"
        password
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        value={form.confirm}
        onChangeText={set('confirm')}
        error={fieldError('confirm')}
      />

      <Button fullWidth loading={isLoading} onPress={handleSubmit}>
        Create account
      </Button>
      <Text style={{ textAlign: 'center', fontSize: 12, color: colors.charcoal50 }}>You will be signed in right away.</Text>
    </AuthLayout>
  );
}
