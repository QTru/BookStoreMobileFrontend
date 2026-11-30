import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, TextInput } from 'react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import { AlertTriangle, ChevronRight, Tag, TicketPercent, X } from 'lucide-react-native';
import { useAppDispatch } from '@/store/hooks';
import type { Voucher } from '@/types/voucher.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { normalizeText } from '@/utils/normalizeText';
import Modal from '@/components/common/Modal/Modal';
import Button from '@/components/common/Button/Button';
import { colors } from '@/styles/colors';
import { applyVoucher, removeVoucher } from '../../cartSlice';
import { useGetVouchersQuery, useLazyLookupVoucherQuery } from '../../services/voucherApi';
import { describeVoucher, voucherEligibility, voucherValidUntil, type VoucherEligibility } from '../../voucherRules';
import type { AppliedVoucher } from '../../hooks/useAppliedVoucher';

interface VoucherPickerProps {
  /** Order subtotal the vouchers are checked against. */
  subtotal: number;
  applied: AppliedVoucher | null;
}

type Option = { voucher: Voucher; check: VoucherEligibility };

/**
 * Voucher row in the order summary. Without a voucher it opens a bottom sheet: type a code or a
 * campaign name, or pick from the list (vouchers that fit this order first, best saving on top).
 */
export default function VoucherPicker({ subtotal, applied }: VoucherPickerProps) {
  const dispatch = useAppDispatch();

  if (applied) {
    return <AppliedVoucherCard applied={applied} onRemove={() => dispatch(removeVoucher())} />;
  }
  return <VoucherSheetTrigger subtotal={subtotal} onApply={(code) => dispatch(applyVoucher(code))} />;
}

function VoucherSheetTrigger({ subtotal, onApply }: { subtotal: number; onApply: (code: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Text mb={4} fontSize={14} fontWeight="600" color="charcoal">
        Voucher
      </Text>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Choose a voucher">
        <XStack items="center" gap={8} rounded={8} borderWidth={1} borderStyle="dashed" borderColor="charcoal20" px={12} py={12}>
          <TicketPercent size={18} color={colors.accent} />
          <Text flex={1} fontSize={14} color="charcoal70" text="left">
            Enter or choose a voucher
          </Text>
          <ChevronRight size={18} color={colors.charcoal50} />
        </XStack>
      </Pressable>
      {open && (
        <VoucherSheet
          subtotal={subtotal}
          onClose={() => setOpen(false)}
          onApply={(code) => {
            onApply(code);
            setOpen(false);
          }}
        />
      )}
    </View>
  );
}

function VoucherSheet({ subtotal, onApply, onClose }: { subtotal: number; onApply: (code: string) => void; onClose: () => void }) {
  const { data: vouchers = [], isLoading } = useGetVouchersQuery();
  const [lookup, { isFetching: checking }] = useLazyLookupVoucherQuery();
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Matches by code or campaign name, ignoring case and accents; then split by eligibility.
  const { eligible, ineligible } = useMemo(() => {
    const needle = normalizeText(query.trim());
    const options: Option[] = vouchers
      .filter((v) => normalizeText(`${v.code} ${v.campaignName ?? ''}`).includes(needle))
      .map((voucher) => ({ voucher, check: voucherEligibility(voucher, subtotal) }));
    return {
      eligible: options.filter((o) => o.check.eligible).sort((a, b) => b.check.discount - a.check.discount),
      ineligible: options.filter((o) => !o.check.eligible),
    };
  }, [vouchers, query, subtotal]);

  /** Apply with a typed code: use it when it fits, otherwise say why. */
  const submitTyped = async () => {
    const code = query.trim();
    if (!code) return;
    const known = vouchers.find((v) => v.code.toLowerCase() === code.toLowerCase());
    if (known) {
      const check = voucherEligibility(known, subtotal);
      if (check.eligible) onApply(known.code);
      else setError(`${known.code}: ${check.reason}`);
      return;
    }
    // Not running now: ask the server, which also knows expired, upcoming and paused codes.
    const result = await lookup(code, true);
    if (result.data) {
      const check = voucherEligibility(result.data, subtotal);
      if (check.eligible) onApply(result.data.code);
      else setError(`${result.data.code}: ${check.reason}`);
    } else {
      const notFound = result.error && 'status' in result.error && result.error.status === 404;
      setError(notFound ? `"${code}" is not a valid voucher code` : 'Could not check the code. Please try again.');
    }
  };

  return (
    <Modal open variant="sheet" title="Vouchers" onClose={onClose}>
      <YStack gap={6}>
        <XStack gap={8}>
          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setError(null);
            }}
            onSubmitEditing={() => void submitTyped()}
            returnKeyType="go"
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="Enter a code or name"
            placeholderTextColor={colors.charcoal50}
            accessibilityLabel="Voucher code"
            style={{
              flex: 1,
              height: 44,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: error ? colors.red400 : colors.charcoal20,
              backgroundColor: colors.white,
              paddingHorizontal: 12,
              fontSize: 15,
              color: colors.charcoal,
            }}
          />
          <Button disabled={!query.trim()} loading={checking} onPress={() => void submitTyped()} style={{ alignSelf: 'stretch', justifyContent: 'center' }}>
            Apply
          </Button>
        </XStack>
        {error && (
          <Text role="alert" fontSize={12} color="red600" text="left">
            {error}
          </Text>
        )}
      </YStack>

      {isLoading ? (
        <ActivityIndicator color={colors.accent} />
      ) : eligible.length + ineligible.length === 0 ? (
        <Text py={12} text="center" fontSize={14} color="charcoal50">
          {query.trim() ? 'No matching voucher. Press Apply to check the code.' : 'No vouchers right now.'}
        </Text>
      ) : (
        <YStack gap={12}>
          <OptionGroup title="Available for this order" count={eligible.length}>
            {eligible.map((option, i) => (
              <VoucherOption key={option.voucher.code} option={option} best={i === 0} onChoose={() => onApply(option.voucher.code)} />
            ))}
          </OptionGroup>
          <OptionGroup title="Not eligible yet" count={ineligible.length}>
            {ineligible.map((option) => (
              <VoucherOption key={option.voucher.code} option={option} />
            ))}
          </OptionGroup>
        </YStack>
      )}
    </Modal>
  );
}

function OptionGroup({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <YStack gap={6}>
      <Text fontSize={11} fontWeight="600" textTransform="uppercase" letterSpacing={0.5} color="charcoal50" text="left">
        {title} ({count})
      </Text>
      {children}
    </YStack>
  );
}

function VoucherOption({ option, best = false, onChoose }: { option: Option; best?: boolean; onChoose?: () => void }) {
  const { voucher, check } = option;
  const disabled = !check.eligible;

  return (
    <Pressable onPress={onChoose} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}>
      <XStack gap={12} rounded={8} borderWidth={1} borderColor="charcoal10" p={10} opacity={disabled ? 0.5 : 1}>
        <Tag size={16} color={disabled ? colors.charcoal50 : colors.accent} style={{ marginTop: 2 }} />
        <YStack flex={1}>
          <XStack items="center" gap={8}>
            <Text fontSize={14} fontWeight="700" letterSpacing={0.5} color="charcoal">
              {voucher.code}
            </Text>
            {best && (
              <Text rounded={4} bg="accent" px={4} fontSize={10} fontWeight="700" color="white">
                BEST
              </Text>
            )}
          </XStack>
          {voucher.campaignName && (
            <Text numberOfLines={1} fontSize={12} color="charcoal70" text="left">
              {voucher.campaignName}
            </Text>
          )}
          <Text fontSize={12} color="charcoal60" text="left">
            {describeVoucher(voucher)}
            {voucher.minOrderAmount > 0 && ` · Min. order ${formatCurrency(voucher.minOrderAmount)}`}
          </Text>
          <Text fontSize={11} color="charcoal50" text="left">
            {voucherValidUntil(voucher)}
          </Text>
        </YStack>
        <Text maxW={96} text="right" fontSize={12} fontWeight="600" color={check.eligible ? 'accent' : 'charcoal'}>
          {check.eligible ? `Save ${formatCurrency(check.discount)}` : check.reason}
        </Text>
      </XStack>
    </Pressable>
  );
}

/** The applied voucher: what it takes off, or why it does not apply right now. */
function AppliedVoucherCard({ applied, onRemove }: { applied: AppliedVoucher; onRemove: () => void }) {
  const { code, voucher, loading, eligibility } = applied;
  const working = eligibility.eligible;
  const ok = loading || working;

  return (
    <View>
      <Text mb={4} fontSize={14} fontWeight="600" color="charcoal">
        Voucher
      </Text>
      <XStack
        items="flex-start"
        gap={8}
        rounded={8}
        borderWidth={1}
        borderColor={ok ? ('rgba(30,63,59,0.3)' as never) : ('#fcd34d' as never)}
        bg={ok ? 'forest05' : 'amber50'}
        px={12}
        py={8}
      >
        {ok ? (
          <Tag size={16} color={colors.forest} style={{ marginTop: 2 }} />
        ) : (
          <AlertTriangle size={16} color={colors.amber500} style={{ marginTop: 2 }} />
        )}
        <YStack flex={1}>
          <Text fontSize={14} fontWeight="700" letterSpacing={0.5} color="charcoal" text="left">
            {code}
            {working && (
              <Text fontWeight="600" color="accent">{`  −${formatCurrency(eligibility.discount)}`}</Text>
            )}
          </Text>
          {voucher?.campaignName && (
            <Text numberOfLines={1} fontSize={12} color="charcoal70" text="left">
              {voucher.campaignName}
            </Text>
          )}
          {loading && (
            <Text fontSize={12} color="charcoal50" text="left">
              Checking…
            </Text>
          )}
          {!loading && !working && eligibility.reason && (
            <Text fontSize={12} color="amber700" text="left">
              {eligibility.reason.startsWith('Add ') ? `${eligibility.reason} to use this voucher` : eligibility.reason}
            </Text>
          )}
        </YStack>
        <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove voucher ${code}`} hitSlop={10}>
          <X size={16} color={colors.charcoal50} />
        </Pressable>
      </XStack>
    </View>
  );
}
