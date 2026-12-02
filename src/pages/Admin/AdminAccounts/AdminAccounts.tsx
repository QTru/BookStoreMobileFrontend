import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Pagination from '@/components/common/Pagination/Pagination';
import { formatDate } from '@/features/orders/orderLabels';
import { useGetAdminAccountsQuery } from '@/features/admin/services/adminApi';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { ACCOUNT_STATUS, ROLE, USAGE_OPTIONS } from '@/features/admin/adminLabels';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import {
  FilterSelect,
  MultiSelect,
  ResultCount,
  SearchInput,
  Toolbar,
} from '@/features/admin/components/ListControls/ListControls';
import { formatSort, joinList, parseSort, splitList, toggleSort } from '@/features/admin/sorting';
import { AdminPageHeader, Badge } from '@/features/admin/components/AdminUi/AdminUi';
import type { AccountStatus, AdminAccountRow, Role, Usage } from '@/types/admin.types';

const DEFAULTS = { q: '', role: '', status: '', usage: '', sort: '' };

/** Registered accounts, newest first. Passwords are never shown (nor sent by the server). */
export default function AdminAccounts() {
  const { values, page, update } = useListParams(DEFAULTS);
  const { data, isLoading, isFetching } = useGetAdminAccountsQuery({
    q: values.q,
    role: splitList(values.role) as Role[],
    status: splitList(values.status) as AccountStatus[],
    usage: values.usage as Usage,
    sort: values.sort,
    page: page - 1,
  });

  useEffect(() => {
    document.title = 'Accounts · Admin';
  }, []);

  const sort = parseSort(values.sort);
  const columns: Column<AdminAccountRow>[] = [
    {
      key: 'name',
      sortKey: 'name',
      header: 'Account',
      className: 'min-w-56',
      render: (a) => (
        <Link to={`/admin/accounts/${a.id}`} className="group block">
          <span className="font-semibold group-hover:text-accent">{a.fullName}</span>
          <span className="block text-xs text-charcoal/60">{a.email}</span>
        </Link>
      ),
    },
    {
      key: 'phone',
      sortKey: 'phone',
      header: 'Phone',
      render: (a) => a.phone ?? <span className="text-charcoal/30">—</span>,
    },
    {
      key: 'role',
      sortKey: 'role',
      header: 'Role',
      render: (a) => <Badge label={ROLE[a.role].label} className={ROLE[a.role].badge} />,
    },
    {
      key: 'status',
      sortKey: 'status',
      header: 'Status',
      render: (a) => <Badge label={ACCOUNT_STATUS[a.status].label} className={ACCOUNT_STATUS[a.status].badge} />,
    },
    {
      key: 'orders',
      sortKey: 'orders',
      header: 'Orders',
      className: 'text-right',
      render: (a) =>
        a.orderCount > 0 ? (
          <Link
            to={`/admin/orders?q=${encodeURIComponent(a.email)}`}
            className="font-semibold text-forest hover:underline"
          >
            {a.orderCount}
          </Link>
        ) : (
          <span className="text-charcoal/40">0</span>
        ),
    },
    {
      key: 'created',
      sortKey: 'created',
      header: 'Registered',
      className: 'whitespace-nowrap',
      render: (a) => formatDate(a.createdAt),
    },
    {
      key: 'login',
      sortKey: 'lastLogin',
      header: 'Last login',
      className: 'whitespace-nowrap',
      render: (a) => (a.lastLoginAt ? formatDate(a.lastLoginAt) : <span className="text-charcoal/40">Never</span>),
    },
    {
      key: 'delete',
      header: 'Delete',
      render: (a) =>
        a.deletable ? (
          <span className="text-xs font-semibold text-forest">Possible</span>
        ) : (
          <span className="text-xs text-charcoal/50" title={a.blockedReasons.join('; ')}>
            {a.blockedReasons[0]}
          </span>
        ),
    },
  ];

  const filtered = Object.entries(values).some(([k, v]) => v !== DEFAULTS[k as keyof typeof DEFAULTS]);
  return (
    <>
      <AdminPageHeader
        title="Accounts"
        description="An account that has placed orders cannot be deleted: disable it instead. Open an account to edit it."
      />
      <Toolbar active={filtered} onClear={() => update(DEFAULTS)}>
        <SearchInput
          value={values.q}
          onChange={(q) => update({ q })}
          placeholder="Name, email or phone"
          label="Search accounts"
        />
        <MultiSelect
          label="Role"
          values={splitList(values.role)}
          onChange={(v) => update({ role: joinList(v) })}
          options={(Object.keys(ROLE) as Role[]).map((r) => ({ value: r, label: ROLE[r].label }))}
        />
        <MultiSelect
          label="Status"
          values={splitList(values.status)}
          onChange={(v) => update({ status: joinList(v) })}
          options={(Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => ({
            value: s,
            label: ACCOUNT_STATUS[s].label,
          }))}
        />
        <FilterSelect
          label="Delete"
          value={values.usage}
          onChange={(usage) => update({ usage })}
          options={USAGE_OPTIONS}
        />
      </Toolbar>
      {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="accounts" />}
      <DataTable
        caption="Accounts"
        columns={columns}
        rows={data?.content}
        rowKey={(a) => a.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        empty="No account matches these filters."
        sort={sort}
        onSort={(key) => update({ sort: formatSort(toggleSort(sort, key)) })}
      />
      {data && (
        <div className="mt-4">
          <Pagination page={page} totalPages={data.totalPages} onPageChange={(p) => update({ page: p })} />
        </div>
      )}
    </>
  );
}
