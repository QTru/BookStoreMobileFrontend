import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useAppSelector } from '@/store/hooks';
import { safeRedirect } from '@/utils/safeRedirect';
import { toQueryError } from '@/services/axiosBaseQuery';
import { selectIsLoggedIn } from '@/features/auth/authSlice';
import { useLoginMutation } from '@/features/auth/services/authApi';
import { validateEmail } from '@/features/auth/authValidation';
import AuthLayout from '@/features/auth/components/AuthLayout/AuthLayout';
import FormField from '@/components/common/FormField/FormField';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import { colors } from '@/styles/colors';

// Seed accounts (database/seed.sql, password 123456). Shown in development builds only.
const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'an.vu.04@gmail.com' },
  { label: 'Admin', email: 'admin@bookstore.vn' },
];

export default function Login() {
  const params = useLocalSearchParams<{ redirect?: string }>();
  const redirect = safeRedirect(params.redirect);
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const [login, { isLoading, error: mutationError }] = useLoginMutation();
  const error = toQueryError(mutationError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string | null; password?: string | null }>({});

  // Already signed in (or just signed in): go where the user was heading.
  useEffect(() => {
    if (isLoggedIn) router.replace(redirect as never);
  }, [isLoggedIn, redirect]);

  const handleSubmit = () => {
    const errors = { email: validateEmail(email), password: password ? null : 'Password is required' };
    setFieldErrors(errors);
    if (errors.email || errors.password) return;
    void login({ email: email.trim(), password, remember });
  };

  // Field-level server errors (400 with "parameter") go under the field; the rest in the banner.
  const serverField = error?.parameter === 'email' || error?.parameter === 'password' ? error.parameter : null;
  const bannerError = error && !serverField ? error.message : null;
  const registerLink = `/register${params.redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;

  return (
    <AuthLayout
      title="Log in"
      subtitle={
        <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
          New here?{' '}
          <Link href={registerLink as never} replace style={{ fontWeight: '600', color: colors.accent }}>
            Create an account
          </Link>
        </Text>
      }
    >
      {bannerError && <ErrorBanner message={bannerError} />}

      <FormField
        label="Email"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        value={email}
        onChangeText={setEmail}
        error={fieldErrors.email ?? (serverField === 'email' ? error?.message : null)}
      />
      <FormField
        label="Password"
        password
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        value={password}
        onChangeText={setPassword}
        error={fieldErrors.password ?? (serverField === 'password' ? error?.message : null)}
      />

      <Checkbox checked={remember} onChange={setRemember}>
        <Text style={{ fontSize: 14, color: colors.charcoal }}>
          Remember me{' '}
          <Text style={{ fontSize: 12, color: colors.charcoal50 }}>(stay signed in after closing the app)</Text>
        </Text>
      </Checkbox>

      <Button fullWidth loading={isLoading} onPress={handleSubmit}>
        Log in
      </Button>

      {__DEV__ && (
        <View style={{ gap: 8, borderRadius: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.charcoal20, padding: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.charcoal60 }}>
            Development only: seed accounts (password 123456)
          </Text>
          {DEMO_ACCOUNTS.map((account) => (
            <Pressable
              key={account.email}
              onPress={() => {
                setEmail(account.email);
                setPassword('123456');
                setFieldErrors({});
              }}
              style={{ borderRadius: 4, borderWidth: 1, borderColor: colors.charcoal20, paddingHorizontal: 8, paddingVertical: 6 }}
            >
              <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                {account.label}: {account.email}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </AuthLayout>
  );
}
