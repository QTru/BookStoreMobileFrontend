import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Combine, Laptop, UserRound, type LucideIcon } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import Button from '@/components/common/Button/Button';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import type { MergeStrategy } from '@/types/cart.types';
import { colors } from '@/styles/colors';
import { mergeChosen, selectMergePrompt, type CartSnapshot } from '../../cartSlice';

const describe = ({ lines, voucherCode }: CartSnapshot) => {
  const copies = lines.reduce((sum, l) => sum + l.quantity, 0);
  const titles = `${lines.length} ${lines.length === 1 ? 'title' : 'titles'}, ${copies} ${copies === 1 ? 'item' : 'items'}`;
  return voucherCode ? `${titles} · voucher ${voucherCode}` : titles;
};

/**
 * Shown after logging in when this device had a guest cart and the account already had a different
 * saved cart. Merging is preselected; closing the dialog (back button, ×) merges too, so nothing is lost.
 */
export default function CartMergeDialog() {
  const dispatch = useAppDispatch();
  const prompt = useAppSelector(selectMergePrompt);
  const [choice, setChoice] = useState<MergeStrategy>('MERGE');

  if (!prompt) return null;

  const options: { value: MergeStrategy; icon: LucideIcon; title: string; detail: string }[] = [
    {
      value: 'MERGE',
      icon: Combine,
      title: 'Combine both carts',
      detail: 'Quantities are added up (within stock). The voucher saving you the most is kept.',
    },
    { value: 'LOCAL', icon: Laptop, title: 'Use the cart from this device', detail: describe(prompt.guest) },
    { value: 'SERVER', icon: UserRound, title: 'Use the cart saved in your account', detail: describe(prompt.server) },
  ];

  const confirm = (strategy: MergeStrategy) => {
    dispatch(mergeChosen(strategy));
    setChoice('MERGE');
  };

  return (
    <Modal
      open
      title="You have two carts"
      description={`This device: ${describe(prompt.guest)}. Your account: ${describe(prompt.server)}.`}
      onClose={() => confirm('MERGE')}
    >
      <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
        {options.map(({ value, icon: Icon, title, detail }) => {
          const selected = choice === value;
          return (
            <Pressable
              key={value}
              onPress={() => setChoice(value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 12,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: selected ? colors.forest : colors.charcoal10,
                backgroundColor: selected ? colors.forest05 : colors.white,
                padding: 12,
              }}
            >
              <Icon size={20} color={colors.forest} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600', color: colors.charcoal }}>{title}</Text>
                <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{detail}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
        E-books you already own are removed, and quantities are limited to what is in stock.
      </Text>
      <Button fullWidth onPress={() => confirm(choice)}>
        Continue
      </Button>
    </Modal>
  );
}
