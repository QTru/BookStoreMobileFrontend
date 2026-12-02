import { useState } from 'react';
import { View } from 'react-native';
import { XCircle } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import Button from '@/components/common/Button/Button';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { colors } from '@/styles/colors';
import { useCancelUnpaidOrderMutation } from '../../services/checkoutApi';

interface CancelUnpaidOrderButtonProps {
  code: string;
  /** Called once the order is cancelled (e.g. to leave the payment screen). */
  onCancelled?: () => void;
}

/** "Cancel order" for an order paid online and not paid yet, after a confirmation. */
export default function CancelUnpaidOrderButton({ code, onCancelled }: CancelUnpaidOrderButtonProps) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [cancel, { isLoading }] = useCancelUnpaidOrderMutation();

  const confirm = async () => {
    try {
      await cancel(code).unwrap();
      setOpen(false);
      dispatch(showToast({ message: `Order ${code} was cancelled.` }));
      onCancelled?.();
    } catch (caught) {
      setOpen(false);
      const failure = toQueryError(caught as QueryError);
      dispatch(showToast({ tone: 'warning', message: failure?.message ?? 'Something went wrong' }));
    }
  };

  return (
    <>
      <Button variant="outline" fullWidth onPress={() => setOpen(true)} icon={<XCircle size={16} color={colors.charcoal} />}>
        Cancel order
      </Button>
      <Modal
        open={open}
        title="Cancel this order?"
        description={`Order ${code} has not been paid. Cancelling it releases the books held for you and gives back the voucher, if any.`}
        onClose={() => setOpen(false)}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="ghost" onPress={() => setOpen(false)}>
            Keep order
          </Button>
          <Button variant="danger" loading={isLoading} onPress={() => void confirm()}>
            Cancel order
          </Button>
        </View>
      </Modal>
    </>
  );
}
