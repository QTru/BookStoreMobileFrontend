import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { adminError } from '@/features/admin/adminErrors';
import { AdminPageHeader, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import ReceiptForm from '@/features/admin/components/ReceiptForm/ReceiptForm';
import { useGetAdminReceiptQuery, useGetReceiptLookupsQuery } from '@/features/admin/services/adminApi';

const back = (
  <Link
    to="/admin/stock-receipts"
    className="mb-2 inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-accent"
  >
    <ArrowLeft size={16} /> Stock receipts
  </Link>
);

/** /admin/stock-receipts/new and /admin/stock-receipts/:id/edit: loads what the form needs, then shows it. */
export default function AdminStockReceiptEdit() {
  const { id: routeId } = useParams();
  const id = routeId ? Number(routeId) : undefined;
  const validId = id === undefined || (Number.isSafeInteger(id) && id > 0);
  const [loadedAt, setLoadedAt] = useState(0);
  const receipt = useGetAdminReceiptQuery(id ?? 0, {
    skip: id === undefined || !validId,
    refetchOnMountOrArgChange: true,
  });
  const lookups = useGetReceiptLookupsQuery();

  useEffect(() => {
    document.title = `${id ? 'Edit draft' : 'New stock receipt'} · Admin`;
  }, [id]);

  const error = receipt.error ?? lookups.error;
  if (!validId || error) {
    return (
      <>
        <AdminPageHeader back={back} title="Stock receipt" />
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {!validId ? 'This receipt does not exist.' : adminError(error).message}
        </p>
      </>
    );
  }
  if ((id !== undefined && !receipt.currentData) || !lookups.data) {
    return <div role="status" aria-label="Loading" className="h-80 animate-pulse rounded-lg bg-charcoal/10" />;
  }
  if (receipt.currentData && receipt.currentData.status !== 'DRAFT') {
    return (
      <>
        <AdminPageHeader back={back} title={receipt.currentData.code} />
        <Panel title="Read only">
          <p className="text-sm text-charcoal/70">Only a draft can be edited.</p>
          <Link
            to={`/admin/stock-receipts/${receipt.currentData.id}`}
            className="mt-3 inline-block text-sm font-semibold text-forest hover:underline"
          >
            View the receipt
          </Link>
        </Panel>
      </>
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
