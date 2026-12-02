import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Download, PackageX, Truck, type LucideIcon } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useAppliedVoucher } from '@/features/cart/hooks/useAppliedVoucher';
import VoucherPicker from '@/features/cart/components/VoucherPicker/VoucherPicker';
import { showToast } from '@/store/slices/toastSlice';
import { setQuantity } from '@/features/cart/cartSlice';
import { lineGroup, maxQuantity, type LineGroup } from '@/features/cart/cartRules';
import { useCartItems, type CartItem } from '@/features/cart/hooks/useCartItems';
import { useCartActions } from '@/features/cart/hooks/useCartActions';
import CartLineItem, { CartLineProblem, CartLineSkeleton } from '@/features/cart/components/CartLineItem/CartLineItem';
import CartSummary from '@/features/cart/components/CartSummary/CartSummary';
import EmptyCart from '@/features/cart/components/EmptyCart/EmptyCart';
import Screen from '@/components/common/Screen/Screen';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

type ReadyItem = Extract<CartItem, { status: 'ready' }>;

// Only in-stock copies are sold. Lines that sold out since they were added stay visible (not counted)
// so the customer can switch format or remove them, instead of them silently disappearing.
const GROUPS: { id: LineGroup; title: string; note: string; icon: LucideIcon }[] = [
  { id: 'now', title: 'Ships now', note: 'In stock', icon: Truck },
  { id: 'digital', title: 'Digital', note: 'Available instantly after payment', icon: Download },
  { id: 'soldOut', title: 'Out of stock', note: 'Not included in your total', icon: PackageX },
];

/** "nhung-nguoi-kinh-te-hoc-220" -> "Nhung nguoi kinh te hoc" (when the book itself can't be loaded). */
const titleFromSlug = (slug: string) => {
  const words = slug.replace(/-\d+$/, '').replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const cardStyle = { borderRadius: 12, backgroundColor: colors.white, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.charcoal10 } as const;

export default function Cart() {
  const dispatch = useAppDispatch();
  const { items, retry } = useCartItems();
  const actions = useCartActions();
  const cart = useAppSelector((state) => state.cart);

  const ready = items.filter((i): i is ReadyItem => i.status === 'ready');

  // Stock may have dropped since the book was added: bring quantities back down to what is left.
  // Sold-out lines (max 0) are left as they are and shown in their own section.
  // Not while the signed-in cart is still loading: those lines are about to be replaced.
  useEffect(() => {
    if (cart.status === 'loading') return;
    for (const { line, book, variant } of ready) {
      const max = maxQuantity(variant);
      if (max > 0 && line.quantity > max) {
        dispatch(setQuantity({ variantId: line.variantId, quantity: max, max }));
        dispatch(
          showToast({
            tone: 'warning',
            message: `Quantity updated: only ${max} of ${book.title} left in stock.`,
          }),
        );
      }
    }
  }, [dispatch, ready, cart.status]);

  // Totals (and the voucher check against orders.subtotal) only count lines that can be bought now.
  const buyable = ready.filter((i) => lineGroup(i.variant) !== 'soldOut');
  const soldOutCount = ready.length - buyable.length;
  const subtotal = buyable.reduce((sum, i) => sum + i.variant.salePrice * i.line.quantity, 0);
  const appliedVoucher = useAppliedVoucher(subtotal);
  const stillLoading = items.some((i) => i.status === 'loading');

  // Signed in, the cart is loaded from (or merged into) the account first.
  if (cart.status === 'loading') return <CartLoading />;
  if (items.length === 0) {
    return (
      <Screen>
        <EmptyCart />
      </Screen>
    );
  }

  // Until every book has loaded the subtotal is incomplete: show the voucher as "checking", take nothing off.
  const voucherForUi = appliedVoucher && stillLoading ? { ...appliedVoucher, loading: true } : appliedVoucher;
  const voucherDiscount = appliedVoucher && !stillLoading ? appliedVoucher.eligibility.discount : 0;

  const coverTotal = buyable.reduce((sum, i) => sum + i.variant.coverPrice * i.line.quantity, 0);
  const itemCount = buyable.reduce((sum, i) => sum + i.line.quantity, 0);
  const others = items.filter((i) => i.status !== 'ready');

  return (
    <Screen gap={20}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <View>
          <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 28, fontWeight: '700', color: colors.charcoal }}>
            Your cart
          </Text>
          <Text style={{ marginTop: 2, color: colors.charcoal70 }}>
            {items.length} {items.length === 1 ? 'title' : 'titles'}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Pressable onPress={() => router.push('/catalogue')} accessibilityRole="link" hitSlop={8}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.accent }}>Continue shopping</Text>
          </Pressable>
          <Pressable onPress={() => actions.clear(cart)} accessibilityRole="button" hitSlop={8}>
            <Text style={{ fontSize: 14, color: colors.charcoal50 }}>Clear cart</Text>
          </Pressable>
        </View>
      </View>

      {others.length > 0 && (
        <View style={cardStyle}>
          {others.map((item, i) => {
            const title = 'book' in item && item.book ? item.book.title : titleFromSlug(item.line.slug);
            return (
              <View key={item.line.variantId} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.charcoal10 } : undefined}>
                {item.status === 'loading' ? (
                  <CartLineSkeleton />
                ) : (
                  <CartLineProblem
                    title={title}
                    message={item.status === 'unavailable' ? 'no longer available' : 'could not be loaded'}
                    onRetry={item.status === 'error' ? () => retry(item.line.slug) : undefined}
                    onRemove={() => actions.remove(item.line, item.index, title)}
                  />
                )}
              </View>
            );
          })}
        </View>
      )}

      {GROUPS.map((group) => {
        const groupItems = ready.filter((i) => lineGroup(i.variant) === group.id);
        if (groupItems.length === 0) return null;
        const Icon = group.icon;
        return (
          <View key={group.id} style={cardStyle}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.charcoal10, paddingVertical: 12 }}
            >
              <Icon size={18} color={group.id === 'soldOut' ? colors.red600 : colors.forest} />
              <Text accessibilityRole="header" style={{ fontWeight: '600', color: colors.charcoal }}>
                {group.title}
              </Text>
              <Text style={{ fontSize: 14, color: colors.charcoal50 }}>· {group.note}</Text>
            </View>
            {groupItems.map((item, i) => (
              <View key={item.line.variantId} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.charcoal10 } : undefined}>
                <CartLineItem line={item.line} index={item.index} book={item.book} variant={item.variant} />
              </View>
            ))}
          </View>
        );
      })}

      <CartSummary
        itemCount={itemCount}
        subtotal={subtotal}
        savings={coverTotal - subtotal}
        voucherDiscount={voucherDiscount}
        voucherCode={appliedVoucher?.code ?? null}
        voucherSlot={<VoucherPicker subtotal={subtotal} applied={voucherForUi} />}
        pending={others.length > 0}
        soldOutCount={soldOutCount}
      />
    </Screen>
  );
}

function CartLoading() {
  return (
    <Screen gap={16}>
      <Skeleton width={180} height={34} />
      <View style={cardStyle}>
        {[0, 1, 2].map((i) => (
          <CartLineSkeleton key={i} />
        ))}
      </View>
      <Skeleton height={240} radius={12} />
    </Screen>
  );
}
