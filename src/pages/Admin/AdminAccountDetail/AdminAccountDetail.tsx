import { useEffect, useState, type SubmitEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, MapPin, Unlock } from 'lucide-react';
import FormField from '@/components/common/FormField/FormField';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate, formatDateTime } from '@/features/orders/orderLabels';
import { formatArea } from '@/features/account/addressValidation';
import {
  useDeleteAccountMutation,
  useGetAdminAccountQuery,
  useUpdateAccountMutation,
} from '@/features/admin/services/adminApi';
import { ACCOUNT_STATUS, ROLE } from '@/features/admin/adminLabels';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { hasErrors, validateAccount, type AccountField } from '@/features/admin/adminValidation';
import AdminOrdersTable from '@/features/admin/components/AdminOrdersTable/AdminOrdersTable';
import { AdminPageHeader, Badge, DeleteButton, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import { buttonClass } from '@/features/admin/adminStyles';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import type { AccountUpdateInput, AdminAccountDetail as Detail } from '@/types/admin.types';

const FIELDS: readonly AccountField[] = ['fullName', 'email', 'phone', 'status'];

const back = (
  <Link to="/admin/accounts" className="mb-2 inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-accent">
    <ArrowLeft size={16} /> Accounts
  </Link>
);

/** One account: edit details and status, addresses, order summary, delete (only if it never ordered). */
export default function AdminAccountDetail() {
  const id = Number(useParams().id);
  const { data, isLoading, error } = useGetAdminAccountQuery(id);

  useEffect(() => {
    document.title = `${data?.account.fullName ?? 'Account'} · Admin`;
  }, [data?.account.fullName]);

  if (isLoading) {
    return (
      <>
        {back}
        <div className="mt-2 h-8 w-64 animate-pulse rounded bg-charcoal/10" />
        <div className="mt-5 h-80 animate-pulse rounded-lg bg-charcoal/10" />
      </>
    );
  }
  if (error || !data) {
    return (
      <>
        {back}
        <p className="mt-4 rounded-lg bg-white p-8 text-center ring-1 ring-charcoal/10">
          {error && 'status' in error && error.status === 404 ? 'This account does not exist.' : 'Could not load it.'}
        </p>
      </>
    );
  }
  return <AccountPage key={`${data.account.id}-${data.account.email}-${data.account.status}`} detail={data} />;
}

function AccountPage({ detail }: { detail: Detail }) {
  const { account, self } = detail;
  const navigate = useNavigate();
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

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      message: (
        <>
          <strong>{account.email}</strong> will be deleted with its addresses, wishlist and saved cart. This cannot be
          undone.
        </>
      ),
      confirmLabel: 'Delete account',
      danger: true,
      run: async () => {
        try {
          await remove(account.id).unwrap();
          dispatch(showToast({ message: `Account ${account.email} was deleted.` }));
          navigate('/admin/accounts', { replace: true });
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  return (
    <>
      <AdminPageHeader
        back={back}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {account.fullName}
            <Badge label={ROLE[account.role].label} className={ROLE[account.role].badge} />
            <Badge label={ACCOUNT_STATUS[account.status].label} className={ACCOUNT_STATUS[account.status].badge} />
            {self && <Badge label="You" className="bg-accent/15 text-accent" />}
          </span>
        }
        description={
          <>
            Registered {formatDateTime(account.createdAt)} · last login{' '}
            {account.lastLoginAt ? formatDateTime(account.lastLoginAt) : 'never'}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-5">
          <Panel title="Details">
            <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
              {banner && (
                <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                  {banner}
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Full name"
                  value={form.fullName}
                  maxLength={150}
                  onChange={(e) => set('fullName', e.target.value)}
                  error={errors.fullName}
                />
                <FormField
                  label="Phone"
                  optional
                  type="tel"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  error={errors.phone}
                />
              </div>
              <FormField
                label="Email"
                type="email"
                value={form.email}
                maxLength={255}
                onChange={(e) => set('email', e.target.value)}
                error={errors.email}
                hint="The customer logs in with this email."
              />
              <p className="text-xs text-charcoal/50">
                The password is never shown. Customers change it themselves from their account page.
              </p>
              <div className="flex justify-end">
                <button type="submit" disabled={saving} className={buttonClass.primary}>
                  Save details
                </button>
              </div>
            </form>
          </Panel>

          <Panel title={`Recent orders (${account.orderCount} in total)`}>
            {detail.recentOrders.length === 0 ? (
              <p className="text-sm text-charcoal/60">No order yet.</p>
            ) : (
              <>
                <AdminOrdersTable orders={detail.recentOrders} hideCustomer />
                {account.orderCount > detail.recentOrders.length && (
                  <Link
                    to={`/admin/orders?q=${encodeURIComponent(account.email)}`}
                    className="mt-3 inline-block text-sm font-semibold text-forest hover:underline"
                  >
                    See all {account.orderCount} orders
                  </Link>
                )}
              </>
            )}
          </Panel>

          <Panel title={`Addresses (${detail.addresses.length})`}>
            {detail.addresses.length === 0 ? (
              <p className="text-sm text-charcoal/60">No saved address.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {detail.addresses.map((a) => (
                  <li key={a.id} className="rounded-md border border-charcoal/10 p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <MapPin size={14} className="text-forest" /> {a.recipientName}
                      {a.isDefault && <Badge label="Default" className="bg-forest/10 text-forest" />}
                    </p>
                    <p className="text-charcoal/60">{a.phone}</p>
                    <p className="mt-1 text-charcoal/70">
                      {a.addressLine}, {formatArea(a)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <Panel title="Summary">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-charcoal/60">Orders</dt>
                <dd className="font-semibold">{account.orderCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal/60">Total spent</dt>
                <dd className="font-semibold">{formatCurrency(detail.totalSpent)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal/60">Customer since</dt>
                <dd>{formatDate(account.createdAt)}</dd>
              </div>
            </dl>
          </Panel>
          <Panel title="Access">
            {self ? (
              <p className="text-sm text-charcoal/60">This is your own account: you cannot disable or delete it.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <button type="button" onClick={toggleStatus} className={buttonClass.secondary}>
                    {account.status === 'ACTIVE' ? <Lock size={16} /> : <Unlock size={16} />}
                    {account.status === 'ACTIVE' ? 'Disable account' : 'Enable account'}
                  </button>
                  <p className="mt-1.5 text-xs text-charcoal/60">
                    A disabled account cannot log in. Its orders and history are kept.
                  </p>
                </div>
                <div className="border-t border-charcoal/10 pt-4">
                  <DeleteButton
                    deletable={account.deletable}
                    reasons={account.blockedReasons}
                    label="Delete account"
                    onDelete={askDelete}
                  />
                </div>
              </div>
            )}
          </Panel>
        </aside>
      </div>
      {confirm.dialog}
    </>
  );
}
