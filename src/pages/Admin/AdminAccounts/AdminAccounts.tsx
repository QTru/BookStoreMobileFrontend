import { Pressable } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, XStack, YStack } from 'tamagui';
import { router } from 'expo-router';
import { Users } from 'lucide-react-native';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { ADMIN_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';
import { formatDate } from '@/features/orders/orderLabels';
import { useGetAdminAccountsQuery } from '@/features/admin/services/adminApi';
import { adminError } from '@/features/admin/adminErrors';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { ACCOUNT_STATUS, ROLE, USAGE_OPTIONS } from '@/features/admin/adminLabels';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import ListControls, {
  FilterSelect,
  MultiSelect,
  ResultCount,
} from '@/features/admin/components/ListControls/ListControls';
import { joinList, splitList } from '@/features/admin/sorting';
import { AdminCard, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import type { AccountStatus, Role, Usage } from '@/types/admin.types';

const DEFAULTS = { q: '', role: '', status: '', usage: '', sort: '' };

const SORTS = [
  { key: 'name', label: 'Name' },
  { key: 'phone', label: 'Phone' },
  { key: 'role', label: 'Role' },
  { key: 'status', label: 'Status' },
  { key: 'orders', label: 'Orders' },
  { key: 'created', label: 'Registered' },
  { key: 'lastLogin', label: 'Last login' },
];

const ROLE_OPTIONS = (Object.keys(ROLE) as Role[]).map((r) => ({ value: r, label: ROLE[r].label }));
const STATUS_OPTIONS = (Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => ({
  value: s,
  label: ACCOUNT_STATUS[s].label,
}));

/** Registered accounts, newest first. Passwords are never shown (nor sent by the server). */
export default function AdminAccounts() {
  const { values, page, update } = useListParams(DEFAULTS);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminAccountsQuery(
    {
      q: values.q,
      role: splitList(values.role) as Role[],
      status: splitList(values.status) as AccountStatus[],
      usage: values.usage as Usage,
      sort: values.sort,
      page: page - 1,
    },
    usePolling(ADMIN_POLL_MS),
  );

  const filterCount = [values.role, values.status, values.usage].filter(Boolean).length;

  return (
    <AdminList
      data={data?.content}
      keyExtractor={(a) => a.id}
      loading={isLoading}
      fetching={isFetching && !isLoading}
      error={error && data === undefined ? adminError(error).message : null}
      onRetry={() => void refetch()}
      onRefresh={() => refetch()}
      page={page}
      totalPages={data?.totalPages}
      onPageChange={(p) => update({ page: p })}
      empty={{ title: 'No account matches these filters.', icon: Users }}
      header={
        <YStack gap={4}>
          <StaleBanner show={isError && data !== undefined} onRetry={() => void refetch()} />
          <Text fontSize={13} color="charcoal60" mb={8} text="left">
            An account that has placed orders cannot be deleted: disable it instead. Open an account to edit it.
          </Text>
          <ListControls
            search={{ value: values.q, onChange: (q) => update({ q }), placeholder: 'Name, email or phone', label: 'Search accounts' }}
            sort={{ options: SORTS, value: values.sort, onChange: (sort) => update({ sort }) }}
            filterCount={filterCount}
            onClear={() => update(DEFAULTS)}
            filters={
              <>
                <MultiSelect
                  label="Role"
                  values={splitList(values.role)}
                  onChange={(v) => update({ role: joinList(v) })}
                  options={ROLE_OPTIONS}
                />
                <MultiSelect
                  label="Status"
                  values={splitList(values.status)}
                  onChange={(v) => update({ status: joinList(v) })}
                  options={STATUS_OPTIONS}
                />
                <FilterSelect
                  label="Delete"
                  value={values.usage}
                  onChange={(usage) => update({ usage })}
                  options={USAGE_OPTIONS}
                />
              </>
            }
          />
          {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="accounts" />}
        </YStack>
      }
      renderItem={(a, index) => (
        <Animated.View entering={index < 10 ? FadeInDown.duration(220) : undefined}>
          <AdminCard onPress={() => router.push(`/admin/accounts/${a.id}`)}>
            <XStack items="center" flexWrap="wrap" gap={6}>
              <Text fontSize={15} fontWeight="700" color="charcoal">
                {a.fullName}
              </Text>
              <StatusBadge {...ROLE[a.role]} />
              <StatusBadge {...ACCOUNT_STATUS[a.status]} />
            </XStack>
            <Text fontSize={13} color="charcoal60" text="left">
              {a.email}
            </Text>
            {a.phone ? (
              <Text fontSize={13} color="charcoal60" text="left">
                {a.phone}
              </Text>
            ) : null}
            <Text fontSize={12} color="charcoal60" text="left">
              Registered {formatDate(a.createdAt)} · Last login {a.lastLoginAt ? formatDate(a.lastLoginAt) : 'never'}
            </Text>
            <XStack flexWrap="wrap" items="center" gap={12} mt={2}>
              {a.orderCount > 0 ? (
                <Pressable
                  onPress={() => router.push(`/admin/orders?q=${encodeURIComponent(a.email)}`)}
                  accessibilityRole="link"
                  hitSlop={6}
                >
                  <Text fontSize={13} fontWeight="600" color="forest">
                    {a.orderCount} {a.orderCount === 1 ? 'order' : 'orders'}
                  </Text>
                </Pressable>
              ) : (
                <Text fontSize={13} color="charcoal50">
                  0 orders
                </Text>
              )}
              {a.deletable ? (
                <Text fontSize={12} fontWeight="600" color="forest">
                  Can be deleted
                </Text>
              ) : (
                <Text shrink={1} fontSize={12} color="charcoal50" text="left">
                  {a.blockedReasons[0]}
                </Text>
              )}
            </XStack>
          </AdminCard>
        </Animated.View>
      )}
    />
  );
}
