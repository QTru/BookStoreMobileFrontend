import { useRef, useState, useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Text, XStack, YStack } from 'tamagui';
import { router } from 'expo-router';
import { NotebookPen, PackageOpen, RefreshCw } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectUser } from '@/features/auth/authSlice';
import { cartLoaded } from '@/features/cart/cartSlice';
import { showNotices } from '@/features/cart/cartSync';
import { showToast } from '@/store/slices/toastSlice';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { useAddAddressMutation, useGetAddressesQuery } from '@/features/account/services/accountApi';
import { usePasswordConfirmation } from '@/features/account/hooks/usePasswordConfirmation';
import { MAX_ADDRESSES, validateAddress, type AddressErrors, type AddressField } from '@/features/account/addressValidation';
import { checkoutApi, useGetCheckoutQuoteQuery, usePlaceOrderMutation } from '@/features/checkout/services/checkoutApi';
import AddressSection, { type AddressChoice } from '@/features/checkout/components/AddressSection/AddressSection';
import PaymentMethodSection from '@/features/checkout/components/PaymentMethodSection/PaymentMethodSection';
import CheckoutSection from '@/features/checkout/components/CheckoutSection/CheckoutSection';
import CheckoutSummary from '@/features/checkout/components/CheckoutSummary/CheckoutSummary';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import type { CheckoutConflict, PlaceOrderInput, ShippingAddressInput } from '@/types/checkout.types';
import type { PaymentMethod } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

const NOTE_MAX = 500;

const isConflict = (body: unknown): body is CheckoutConflict =>
  !!body && typeof body === 'object' && 'quote' in body && !!(body as CheckoutConflict).quote;

function Header() {
  return (
    <YStack gap={4}>
      <Text role="heading" style={{ fontFamily: serifFont }} fontSize={26} fontWeight="700" color="charcoal" text="left">
        Checkout
      </Text>
      <XStack items="center" gap={8}>
        <Pressable onPress={() => router.push('/cart' as never)} accessibilityRole="link" hitSlop={8}>
          <Text fontSize={12} color="charcoal60">
            Cart
          </Text>
        </Pressable>
        <Text fontSize={12} color="charcoal60">
          ›
        </Text>
        <Text fontSize={12} fontWeight="600" color="charcoal">
          Checkout
        </Text>
        <Text fontSize={12} color="charcoal60">
          ›
        </Text>
        <Text fontSize={12} color="charcoal60">
          Done
        </Text>
      </XStack>
    </YStack>
  );
}

/**
 * Checkout of the saved cart (behind Protected): delivery address (physical books only), payment
 * method and note, then the order as the server priced it. Amounts always come from the server;
 * placing the order sends the total the customer saw, and a different total on the server (price,
 * stock or voucher changed) brings back the new quote to review.
 */
export default function Checkout() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser)!;
  const {
    data: quote,
    isLoading,
    isFetching,
    error,
    refetch,
    fulfilledTimeStamp,
  } = useGetCheckoutQuoteQuery(user.id, { refetchOnMountOrArgChange: true });
  const needsAddress = !!quote?.requiresAddress;
  const { data: addresses = [], isLoading: addressesLoading } = useGetAddressesQuery(user.id, { skip: !needsAddress });
  const [placeOrder, { isLoading: placing }] = usePlaceOrderMutation();
  const [addAddress] = useAddAddressMutation();
  const password = usePasswordConfirmation();

  const [addressChoice, setAddressChoice] = useState<AddressChoice | null>(null);
  const [addressForm, setAddressForm] = useState<ShippingAddressInput>({
    recipientName: user.fullName,
    phone: user.phone ?? '',
    province: '',
    district: '',
    ward: '',
    addressLine: '',
  });
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({});
  const [addressError, setAddressError] = useState<string | null>(null);
  const [saveToBook, setSaveToBook] = useState(false);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [note, setNote] = useState('');
  const [banner, setBanner] = useState<{ tone: 'changed' | 'error'; message: string } | null>(null);

  // Preselect the default address (first in the list), or the form when the book is empty.
  const choice: AddressChoice | null =
    addressChoice !== null && (addressChoice === 'new' || addresses.some((a) => a.id === addressChoice))
      ? addressChoice
      : addressesLoading
        ? null
        : (addresses[0]?.id ?? 'new');

  // Cash on delivery for physical books, otherwise the first allowed method; keep the customer's pick.
  const allowed = quote?.paymentMethods ?? [];
  const paymentMethod = method && allowed.includes(method) ? method : (allowed[0] ?? null);

  // What the server changed in the cart while pricing it (removed, capped...).
  const shownNotices = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!quote || shownNotices.current === fulfilledTimeStamp) return;
    shownNotices.current = fulfilledTimeStamp;
    showNotices(dispatch, quote.notices);
  }, [quote, fulfilledTimeStamp, dispatch]);

  // The banner sits right above the summary (and its button); the toast catches the eye wherever the user is.
  const showBanner = (tone: 'changed' | 'error', message: string) => {
    setBanner({ tone, message });
    dispatch(showToast({ tone: 'warning', message }));
  };

  const setField = (field: AddressField, value: string) => {
    setAddressForm((f) => ({ ...f, [field]: value }));
    setAddressErrors((e) => ({ ...e, [field]: null }));
  };

  const submit = async (target: Pick<PlaceOrderInput, 'addressId' | 'address'>) => {
    if (!quote || !paymentMethod) return;
    setBanner(null);
    try {
      const result = await placeOrder({
        ...target,
        paymentMethod,
        note: note.trim() || undefined,
        expectedTotal: quote.total,
      }).unwrap();
      dispatch(cartLoaded(result.cart));
      router.replace(
        (result.requiresPayment
          ? `/checkout/pay/${result.orderCode}`
          : `/orders/${result.orderCode}?status=placed`) as never,
      );
    } catch (caught) {
      const failure = toQueryError(caught as QueryError) ?? { status: 0, message: 'Something went wrong' };
      if (failure.status === 409 && isConflict(failure.body)) {
        // Show the new amounts; the customer reviews them and places the order again.
        dispatch(checkoutApi.util.upsertQueryData('getCheckoutQuote', user.id, failure.body.quote));
        showBanner('changed', failure.message);
      } else if (failure.parameter?.startsWith('address.')) {
        setAddressErrors({ [failure.parameter.slice('address.'.length) as AddressField]: failure.message });
        dispatch(showToast({ tone: 'warning', message: 'Please check the delivery address.' }));
      } else if (failure.status === 404 && target.addressId) {
        setAddressError('This address is no longer in your address book. Choose another one.');
        dispatch(showToast({ tone: 'warning', message: 'Choose another delivery address.' }));
      } else {
        showBanner('error', failure.message);
      }
    }
  };

  const handlePlaceOrder = () => {
    if (!quote || !paymentMethod) return;
    if (!needsAddress) return void submit({});
    if (choice === null) {
      setAddressError('Choose a delivery address');
      return;
    }
    setAddressError(null);
    if (choice !== 'new') return void submit({ addressId: choice });

    const errors = validateAddress({ ...addressForm, makeDefault: false });
    setAddressErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      dispatch(showToast({ tone: 'warning', message: 'Please complete the delivery address.' }));
      return;
    }
    if (!saveToBook || addresses.length >= MAX_ADDRESSES) return void submit({ address: addressForm });

    // Saved first (asks for the password), then the order is placed with the new address.
    password.ask({
      title: 'Save the address to your address book',
      confirmLabel: 'Save and place order',
      run: async (currentPassword) => {
        const saved = await addAddress({
          ...addressForm,
          makeDefault: addresses.length === 0,
          currentPassword,
        }).unwrap();
        setAddressChoice(saved.id);
        setSaveToBook(false);
        void submit({ addressId: saved.id });
      },
      onError: (failure) => {
        if (failure.parameter && failure.parameter in addressForm) {
          setAddressErrors({ [failure.parameter as AddressField]: failure.message });
        } else {
          dispatch(showToast({ tone: 'warning', message: failure.message }));
        }
      },
    });
  };

  if (isLoading) {
    return (
      <Screen gap={16}>
        <Header />
        <Skeleton height={220} radius={12} />
        <Skeleton height={160} radius={12} />
        <Skeleton height={300} radius={12} />
      </Screen>
    );
  }

  if (error || !quote) {
    return (
      <Screen gap={16}>
        <Header />
        <ErrorBanner message={(error && 'message' in error ? error.message : undefined) ?? 'Something went wrong'} onRetry={() => void refetch()} />
      </Screen>
    );
  }

  if (quote.lines.length === 0) {
    return (
      <Screen gap={16}>
        <Header />
        <EmptyState
          icon={PackageOpen}
          title="There is nothing to check out"
          text={
            quote.soldOutCount > 0
              ? 'Everything in your cart is out of stock right now. Remove those items or switch to another format.'
              : 'Your cart is empty.'
          }
          action={
            <Button onPress={() => router.replace((quote.soldOutCount > 0 ? '/cart' : '/catalogue') as never)}>
              {quote.soldOutCount > 0 ? 'Back to cart' : 'Browse books'}
            </Button>
          }
        />
      </Screen>
    );
  }

  const hasDigital = quote.lines.some((l) => l.digital);
  return (
    <Screen gap={16}>
      <Header />

      {needsAddress && (
        <AddressSection
          addresses={addresses}
          loading={addressesLoading}
          choice={choice}
          onChoose={(next) => {
            setAddressChoice(next);
            setAddressError(null);
          }}
          form={addressForm}
          errors={addressErrors}
          onField={setField}
          saveToBook={saveToBook}
          onSaveToBook={setSaveToBook}
          bookFull={addresses.length >= MAX_ADDRESSES}
          error={addressError}
        />
      )}
      <PaymentMethodSection
        step={needsAddress ? 2 : 1}
        allowed={allowed}
        value={paymentMethod}
        onChange={setMethod}
        hasDigital={hasDigital}
      />
      <CheckoutSection step={needsAddress ? 3 : 2} icon={NotebookPen} title="Note">
        <TextAreaField
          label="Note for the order"
          rows={3}
          maxLength={NOTE_MAX}
          value={note}
          onChangeText={setNote}
          placeholder={needsAddress ? 'e.g. Call before delivering, deliver during office hours…' : 'Anything we should know?'}
          hint={`${note.length}/${NOTE_MAX}`}
        />
      </CheckoutSection>
      {!needsAddress && (
        <Text fontSize={14} color="charcoal60" text="left">
          Only e-books and audiobooks: nothing is shipped. They appear in your library once the payment goes through.
        </Text>
      )}

      {banner &&
        (banner.tone === 'changed' ? (
          <Animated.View entering={FadeIn.duration(200)}>
            <XStack role="alert" items="flex-start" gap={8} rounded={6} bg="amber50" p={12}>
              <RefreshCw size={18} color={colors.amber700} style={{ marginTop: 1 }} />
              <Text flex={1} fontSize={14} color="amber700" text="left">
                {banner.message} The summary now shows the current prices and stock.
              </Text>
            </XStack>
          </Animated.View>
        ) : (
          <ErrorBanner message={banner.message} />
        ))}

      <CheckoutSummary quote={quote} placing={placing} refreshing={isFetching} onPlaceOrder={handlePlaceOrder} />
      {password.dialog}
    </Screen>
  );
}
