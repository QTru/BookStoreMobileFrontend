import { Pressable, Text, View } from 'react-native';
import { CheckCircle2, MapPin, Pencil, Phone, Trash2 } from 'lucide-react-native';
import type { Address } from '@/types/account.types';
import Button from '@/components/common/Button/Button';
import { colors } from '@/styles/colors';
import { formatArea } from '../../addressValidation';

interface AddressCardProps {
  address: Address;
  onEdit: () => void;
  onDelete: () => void;
  onMakeDefault: () => void;
}

/** One address-book entry; the default one is outlined and labelled, the others offer "Set as default". */
export default function AddressCard({ address, onEdit, onDelete, onMakeDefault }: AddressCardProps) {
  return (
    <View
      style={{
        gap: 4,
        borderRadius: 10,
        padding: 14,
        borderWidth: address.isDefault ? 2 : 1,
        borderColor: address.isDefault ? colors.forest : colors.charcoal20,
        backgroundColor: address.isDefault ? colors.forest05 : colors.white,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: colors.charcoal }}>{address.recipientName}</Text>
        {address.isDefault && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, backgroundColor: colors.forest, paddingHorizontal: 8, paddingVertical: 2 }}>
            <CheckCircle2 size={12} color={colors.paper} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.paper }}>Default</Text>
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Phone size={14} color={colors.charcoal70} />
        <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{address.phone}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
        <MapPin size={14} color={colors.charcoal70} style={{ marginTop: 3 }} />
        <Text style={{ flex: 1, fontSize: 14, color: colors.charcoal70 }}>
          {address.addressLine}
          {'\n'}
          {formatArea(address)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16, paddingTop: 10 }}>
        {!address.isDefault && (
          <Button variant="outline" size="sm" onPress={onMakeDefault}>
            Set as default
          </Button>
        )}
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit address of ${address.recipientName}`}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Pencil size={14} color={colors.charcoal70} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal70 }}>Edit</Text>
        </Pressable>
        <Pressable
          onPress={onDelete}
          accessibilityRole="button"
          accessibilityLabel={`Delete address of ${address.recipientName}`}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Trash2 size={14} color={colors.red600} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.red600 }}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}
