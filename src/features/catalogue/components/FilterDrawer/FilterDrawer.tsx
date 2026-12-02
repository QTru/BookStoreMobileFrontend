import type { ReactNode } from 'react';
import { View } from 'react-native';
import Button from '@/components/common/Button/Button';
import Modal from '@/components/common/Modal/Modal';

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  resultCount: number | null;
  children: ReactNode;
}

/** The filter sidebar content in a bottom sheet; changes apply live, the button just closes it. */
export default function FilterDrawer({ open, onClose, resultCount, children }: FilterDrawerProps) {
  return (
    <Modal open={open} title="Filters" onClose={onClose} variant="sheet">
      {children}
      <View style={{ paddingTop: 4 }}>
        <Button onPress={onClose} fullWidth>
          {resultCount === null ? 'Show results' : `Show ${resultCount} results`}
        </Button>
      </View>
    </Modal>
  );
}
