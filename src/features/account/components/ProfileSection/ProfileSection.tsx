import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import type { AuthUser } from '@/types/auth.types';
import { validateEmail, validateFullName, validatePhone } from '@/features/auth/authValidation';
import FormField from '@/components/common/FormField/FormField';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import SectionCard from '@/components/common/SectionCard/SectionCard';
import { colors } from '@/styles/colors';
import { useUpdateProfileMutation } from '../../services/accountApi';
import { usePasswordConfirmation } from '../../hooks/usePasswordConfirmation';

type Field = 'fullName' | 'email' | 'phone';
type Errors = Partial<Record<Field, string | null>>;

const toForm = (user: AuthUser) => ({ fullName: user.fullName, email: user.email, phone: user.phone ?? '' });

/** Name, email and phone: read-only until "Edit", saved after the current password is confirmed. */
export default function ProfileSection({ user }: { user: AuthUser }) {
  const dispatch = useAppDispatch();
  const [updateProfile] = useUpdateProfileMutation();
  const { ask, dialog } = usePasswordConfirmation();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => toForm(user));
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<string | null>(null);

  const initial = toForm(user);
  const changed = (Object.keys(initial) as Field[]).some((field) => form[field].trim() !== initial[field]);

  const startEditing = () => {
    setForm(toForm(user));
    setErrors({});
    setBanner(null);
    setEditing(true);
  };

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: null }));
  };

  const handleSubmit = () => {
    const next: Errors = {
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
    };
    setErrors(next);
    setBanner(null);
    if (Object.values(next).some(Boolean) || !changed) return;

    const emailChanged = form.email.trim().toLowerCase() !== user.email.toLowerCase();
    ask({
      title: 'Save profile changes',
      confirmLabel: 'Save changes',
      run: async (currentPassword) => {
        await updateProfile({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          currentPassword,
        }).unwrap();
        setEditing(false);
        dispatch(
          showToast({
            message: emailChanged ? 'Profile saved. Use your new email next time you log in.' : 'Profile saved.',
          }),
        );
      },
      // 409 email / phone already used, or 400 on a field: show it on that field.
      onError: (error) => {
        if (error.parameter && error.parameter in form) setErrors({ [error.parameter as Field]: error.message });
        else setBanner(error.message);
      },
    });
  };

  const rows: [string, string][] = [
    ['Full name', user.fullName],
    ['Email', user.email],
    ['Phone', user.phone ?? '—'],
  ];

  return (
    <SectionCard
      title="Profile"
      subtitle="Your name and contact details."
      action={
        !editing && (
          <Button variant="outline" size="sm" onPress={startEditing} icon={<Pencil size={14} color={colors.charcoal} />}>
            Edit
          </Button>
        )
      }
    >
      {editing ? (
        <View style={{ gap: 16 }}>
          {banner && <ErrorBanner message={banner} />}
          <FormField label="Full name" autoComplete="name" textContentType="name" value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} />
          <FormField
            label="Email"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            value={form.email}
            onChangeText={set('email')}
            error={errors.email}
            hint="You log in with this email."
          />
          <FormField
            label="Phone"
            optional
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            value={form.phone}
            onChangeText={set('phone')}
            error={errors.phone}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="ghost" onPress={() => setEditing(false)}>
              Cancel
            </Button>
            <Button disabled={!changed} onPress={handleSubmit}>
              Save changes
            </Button>
          </View>
        </View>
      ) : (
        <View>
          {rows.map(([label, value], i) => (
            <View
              key={label}
              style={{
                gap: 2,
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.charcoal10,
              }}
            >
              <Text style={{ fontSize: 13, color: colors.charcoal60 }}>{label}</Text>
              <Text style={{ fontSize: 15, color: colors.charcoal }}>{value}</Text>
            </View>
          ))}
        </View>
      )}
      {dialog}
    </SectionCard>
  );
}
