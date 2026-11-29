import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'tamagui';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { adminError } from '@/features/admin/adminErrors';
import { AdminPageHeader, AdminScreen, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import ReceiptForm from '@/features/admin/components/ReceiptForm/ReceiptForm';
import { useGetAdminReceiptQuery, useGetReceiptLookupsQuery } from '@/features/admin/services/adminApi';

/** /admin/stock-receipts/new and /admin/stock-receipts/[id]/edit: loads what the form needs, then shows it. */
export default function AdminStockReceiptEdit() {
  const { id: routeId } = useLocalSearchParams<{ id?: string }>();
  const id = routeId ? Number(routeId) : undefined;
  const validId = id === undefined || (Number.isSafeInteger(id) && id > 0);
  const [loadedAt, setLoadedAt] = useState(0);
  const receipt = useGetAdminReceiptQuery(id ?? 0, {
    skip: id === undefined || !validId,
    refetchOnMountOrArgChange: true,
  });
  const lookups = useGetReceiptLookupsQuery();

  const error = receipt.error ?? lookups.error;
  if (!validId || error) {
    return (
      <AdminScreen>
        <ErrorBanner
          message={!validId ? 'This receipt does not exist.' : adminError(error).message}
          onRetry={
            validId
              ? () => {
                  if (receipt.error) void receipt.refetch();
                  if (lookups.error) void lookups.refetch();
                }
              : undefined
          }
        />
      </AdminScreen>
    );
  }
  if ((id !== undefined && !receipt.currentData) || !lookups.data) {
    return (
      <AdminScreen>
        <Skeleton height={320} radius={12} />
      </AdminScreen>
    );
  }
  if (receipt.currentData && receipt.currentData.status !== 'DRAFT') {
    const { id: receiptId, code } = receipt.currentData;
    return (
      <AdminScreen>
        <AdminPageHeader title={code} />
        <Panel title="Read only">
          <Text fontSize={14} color="charcoal70" text="left">
            Only a draft can be edited.
          </Text>
          <Button variant="outline" onPress={() => router.replace(`/admin/stock-receipts/${receiptId}`)}>
            View the receipt
          </Button>
        </Panel>
      </AdminScreen>
    );
  }

  return (
    <ReceiptForm
      // A fresh form (and revision) after "Reload receipt", so background refetches never overwrite typing.
      key={`${id ?? 'new'}:${loadedAt}`}
      initial={receipt.currentData}
      suppliers={lookups.data.suppliers}
      reload={async () => {
        await receipt.refetch().unwrap();
        setLoadedAt((n) => n + 1);
      }}
    />
  );
}
