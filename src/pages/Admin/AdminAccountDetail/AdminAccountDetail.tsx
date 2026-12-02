import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Lock, MapPin, Unlock } from 'lucide-react-native';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import FormField from '@/components/common/FormField/FormField';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_STATUS, formatDate, formatDateTime } from '@/features/orders/orderLabels';
import { formatArea } from '@/features/account/addressValidation';
import {
  useDeleteAccountMutation,
  useGetAdminAccountQuery,
  useUpdateAccountMutation,
} from '@/features/admin/services/adminApi';
import { ACCOUNT_STATUS, ROLE } from '@/features/admin/adminLabels';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { hasErrors, validateAccount, type AccountField } from '@/features/admin/adminValidation';
import { AdminScreen, DeleteButton, Panel, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import Badge from '@/components/common/Badge/Badge';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';
import type { AccountUpdateInput, AdminAccountDetail as Detail } from '@/types/admin.types';

const FIELDS: readonly AccountField[] = ['fullName', 'email', 'phone', 'status'];

const muted = { fontSize: 13, color: colors.charcoal60 } as const;

/** One account: edit details and status, addresses, order summary, delete (only if it never ordered). */
export default function AdminAccountDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const { data, isLoading, error, refetch, isFetching } = useGetAdminAccountQuery(id);

  if (isLoading) {
    return (
      <AdminScreen scroll={false}>
        <Skeleton height={32} width={220} />
        <Skeleton height={300} radius={12} style={{ marginTop: 16 }} />
      </AdminScreen>
    );
  }
  if (error || !data) {
    const missing = !!error && 'status' in error && error.status === 404;
    return (
      <AdminScreen>
        <ErrorBanner
          message={missing ? 'This account does not exist.' : 'Could not load it.'}
          onRetry={missing ? undefined : () => void refetch()}
        />
      </AdminScreen>
    );
  }
  return (
    <AccountPage
      key={`${data.account.id}-${data.account.email}-${data.account.status}`}
      detail={data}
      refreshing={isFetching}
      onRefresh={() => void refetch()}
    />
  );
}

function AccountPage({
  detail,
  refreshing,
  onRefresh,
}: {
  detail: Detail;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { account, self } = detail;
  const dispatch = useAppDispatch();
  const [update, { isLoading: saving }] = useUpdateAccountMutation();
  const [remove] = useDeleteAccountMutation();
  const confirm = useConfirm();
  const [form, setForm] = useState<AccountUpdateInput>({
    fullName: account.fullName,
    email: account.email,
    phone: account.phone ?? '',
    status: account.status,
  });
  const [errors, setErrors] = useState<Partial<Record<AccountField, string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const set = (key: AccountField, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: null }));
  };

  const send = async (input: AccountUpdateInput, message: string) => {
    try {
      await update({ id: account.id, ...input }).unwrap();
      dispatch(showToast({ message }));
      return true;
    } catch (caught) {
      setBanner(routeFieldError(adminError(caught), FIELDS, (f, m) => setErrors((e) => ({ ...e, [f]: m }))));
      return false;
    }
  };

  const submit = async () => {
    const next = validateAccount(form);
    setErrors(next);
    setBanner(null);
    if (hasErrors(next)) return;
    await send(
      { ...form, fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() },
      'Account saved.',
    );
  };

  const toggleStatus = () => {
    const disable = account.status === 'ACTIVE';
    confirm.ask({
      title: disable ? 'Disable account?' : 'Enable account?',
      message: disable
        ? `${account.fullName} will be signed out and won't be able to log in until the account is enabled again. Their orders are kept.`
        : `${account.fullName} will be able to log in again.`,
      confirmLabel: disable ? 'Disable' : 'Enable',
      danger: disable,
      run: async () => {
        const ok = await send(
          {
            fullName: account.fullName,
            email: account.email,
            phone: account.phone ?? '',
            status: disable ? 'DISABLED' : 'ACTIVE',
          },
          disable ? 'Account disabled.' : 'Account enabled.',
        );
        if (!ok) throw new Error('not saved');
      },
    });
  };

  const askDelete = () =>
    confirm.ask({
      title: 'Delete account?',
      message: `${account.email} will be deleted with its addresses, wishlist and saved cart. This cannot be undone.`,
      confirmLabel: 'Delete account',
      danger: true,
      run: async () => {
        try {
          await remove(account.id).unwrap();
          dispatch(showToast({ message: `Account ${account.email} was deleted.` }));
          router.replace('/admin/accounts');
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  const allOrders = () => router.push(`/admin/orders?q=${encodeURIComponent(account.email)}`);

  return (
    <AdminScreen onRefresh={onRefresh} refreshing={refreshing}>
      <View style={{ gap: 6 }}>
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 24, fontWeight: '700', color: colors.charcoal }}>
          {account.fullName}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <StatusBadge {...ROLE[account.role]} />
          <StatusBadge {...ACCOUNT_STATUS[account.status]} />
          {self && <Badge tone="accent">You</Badge>}
        </View>
        <Text style={muted}>
          Registered {formatDateTime(account.createdAt)} · last login{' '}
          {account.lastLoginAt ? formatDateTime(account.lastLoginAt) : 'never'}
        </Text>
      </View>

      <Panel title="Details">
        {banner && (
          <Text
            accessibilityRole="alert"
            style={{ borderRadius: 8, backgroundColor: colors.red50, padding: 12, fontSize: 14, color: colors.red700 }}
          >
            {banner}
          </Text>
        )}
        <FormField
          label="Full name"
          value={form.fullName}
          maxLength={150}
          autoComplete="name"
          onChangeText={(v) => set('fullName', v)}
          error={errors.fullName}
        />
        <FormField
          label="Email"
          value={form.email}
          maxLength={255}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          onChangeText={(v) => set('email', v)}
          error={errors.email}
          hint="The customer logs in with this email."
        />
        <FormField
          label="Phone"
          optional
          value={form.phone}
          keyboardType="phone-pad"
          autoComplete="tel"
          onChangeText={(v) => set('phone', v)}
          error={errors.phone}
        />
        <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
          The password is never shown. Customers change it themselves from their account page.
        </Text>
        <Button onPress={() => void submit()} loading={saving} fullWidth>
          Save details
        </Button>
      </Panel>

      <Panel title="Summary">
        <SummaryRow label="Orders" value={String(account.orderCount)} bold />
        <SummaryRow label="Total spent" value={formatCurrency(detail.totalSpent)} bold />
        <SummaryRow label="Customer since" value={formatDate(account.createdAt)} />
      </Panel>

      <Panel title="Access">
        {self ? (
          <Text style={muted}>This is your own account: you cannot disable or delete it.</Text>
        ) : (
          <View style={{ gap: 16 }}>
            <View style={{ gap: 6 }}>
              <Button
                variant="outline"
                onPress={toggleStatus}
                icon={
                  account.status === 'ACTIVE' ? (
                    <Lock size={16} color={colors.charcoal} />
                  ) : (
                    <Unlock size={16} color={colors.charcoal} />
                  )
                }
              >
                {account.status === 'ACTIVE' ? 'Disable account' : 'Enable account'}
              </Button>
              <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                A disabled account cannot log in. Its orders and history are kept.
              </Text>
            </View>
            <DeleteButton
              deletable={account.deletable}
              reasons={account.blockedReasons}
              label="Delete account"
              onDelete={askDelete}
            />
          </View>
        )}
      </Panel>

      <Panel title={`Recent orders (${account.orderCount} in total)`}>
        {detail.recentOrders.length === 0 ? (
          <Text style={muted}>No order yet.</Text>
        ) : (
          <View style={{ gap: 8 }}>
            {detail.recentOrders.map((o) => {
              const status = ORDER_STATUS[o.status];
              return (
                <Pressable
                  key={o.orderCode}
                  onPress={() => router.push(`/admin/orders/${o.orderCode}`)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.charcoal10,
                    padding: 12,
                    backgroundColor: pressed ? colors.forest05 : colors.white,
                  })}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>{o.orderCode}</Text>
                    <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                      {formatDateTime(o.createdAt)} · {o.totalQuantity} {o.totalQuantity === 1 ? 'item' : 'items'}
                      {o.paymentStatus ? ` · ${PAYMENT_STATUS[o.paymentStatus]}` : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                      <Text
                        style={{
                          borderRadius: 999,
                          backgroundColor: status.bg,
                          color: status.fg,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          fontSize: 11,
                          fontWeight: '600',
                          overflow: 'hidden',
                        }}
                      >
                        {status.label}
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.charcoal }}>{formatCurrency(o.total)}</Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.charcoal50} />
                </Pressable>
              );
            })}
            {account.orderCount > detail.recentOrders.length && (
              <Pressable onPress={allOrders} accessibilityRole="link" hitSlop={6}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.forest }}>
                  See all {account.orderCount} orders
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </Panel>

      <Panel title={`Addresses (${detail.addresses.length})`}>
        {detail.addresses.length === 0 ? (
          <Text style={muted}>No saved address.</Text>
        ) : (
          <View style={{ gap: 8 }}>
            {detail.addresses.map((a) => (
              <View key={a.id} style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10, padding: 12, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <MapPin size={14} color={colors.forest} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{a.recipientName}</Text>
                  {a.isDefault && <Badge tone="forest">Default</Badge>}
                </View>
                <Text style={muted}>{a.phone}</Text>
                <Text style={{ fontSize: 13, color: colors.charcoal70 }}>
                  {a.addressLine}, {formatArea(a)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Panel>
      {confirm.dialog}
    </AdminScreen>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: bold ? '700' : '400', color: colors.charcoal }}>{value}</Text>
    </View>
  );
}
