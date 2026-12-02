import { useState } from 'react';
import { View } from 'react-native';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { validateNewPassword } from '@/features/auth/authValidation';
import FormField from '@/components/common/FormField/FormField';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import SectionCard from '@/components/common/SectionCard/SectionCard';
import PasswordStrengthMeter from '@/features/auth/components/PasswordStrengthMeter/PasswordStrengthMeter';
import { useChangePasswordMutation } from '../../services/accountApi';

type Field = 'currentPassword' | 'newPassword' | 'confirm';
const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

/** The current-password field is the confirmation here, so no extra dialog. */
export default function ChangePasswordSection() {
  const dispatch = useAppDispatch();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: null }));
  };

  const handleSubmit = async () => {
    const next = {
      currentPassword: form.currentPassword ? null : 'Enter your current password',
      newPassword:
        validateNewPassword(form.newPassword) ??
        (form.newPassword === form.currentPassword ? 'Choose a password different from the current one' : null),
      confirm: form.confirm === form.newPassword ? null : 'Passwords do not match',
    };
    setErrors(next);
    setBanner(null);
    if (Object.values(next).some(Boolean)) return;

    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }).unwrap();
      setForm(EMPTY);
      dispatch(showToast({ message: 'Password changed. Use it next time you log in.' }));
    } catch (caught) {
      const error = toQueryError(caught as QueryError);
      if (!error) return;
      if (error.parameter === 'currentPassword' || error.parameter === 'newPassword') {
        setErrors({ [error.parameter]: error.message });
      } else {
        setBanner(error.message);
      }
    }
  };

  return (
    <SectionCard title="Change password" subtitle="Use 8 to 64 characters you don't use elsewhere.">
      <View style={{ gap: 16 }}>
        {banner && <ErrorBanner message={banner} />}
        <FormField
          label="Current password"
          password
          autoComplete="current-password"
          textContentType="password"
          value={form.currentPassword}
          onChangeText={set('currentPassword')}
          error={errors.currentPassword}
        />
        <FormField
          label="New password"
          password
          autoComplete="new-password"
          textContentType="newPassword"
          value={form.newPassword}
          onChangeText={set('newPassword')}
          error={errors.newPassword}
          hint={<PasswordStrengthMeter password={form.newPassword} />}
        />
        <FormField
          label="Confirm new password"
          password
          autoComplete="new-password"
          textContentType="newPassword"
          value={form.confirm}
          onChangeText={set('confirm')}
          error={errors.confirm}
        />
        <Button loading={isLoading} onPress={() => void handleSubmit()}>
          Change password
        </Button>
      </View>
    </SectionCard>
  );
}
