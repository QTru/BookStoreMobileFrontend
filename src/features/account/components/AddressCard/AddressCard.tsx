import { Pressable } from 'react-native';
import { CheckCircle2, MapPin, Pencil, Phone, Trash2 } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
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
    <YStack
      gap={4}
      rounded={10}
      p={14}
      borderWidth={address.isDefault ? 2 : 1}
      borderColor={address.isDefault ? 'forest' : 'charcoal20'}
      bg={address.isDefault ? 'forest05' : 'white'}
    >
      <XStack items="flex-start" justify="space-between" gap={8}>
        <Text flex={1} fontSize={15} fontWeight="600" color="charcoal" text="left">
          {address.recipientName}
        </Text>
        {address.isDefault && (
          <XStack items="center" gap={4} rounded={999} bg="forest" px={8} py={2}>
            <CheckCircle2 size={12} color={colors.paper} />
            <Text fontSize={12} fontWeight="600" color="paper">
              Default
            </Text>
          </XStack>
        )}
      </XStack>
      <XStack items="center" gap={6}>
        <Phone size={14} color={colors.charcoal70} />
        <Text fontSize={14} color="charcoal70">
          {address.phone}
        </Text>
      </XStack>
      <XStack items="flex-start" gap={6}>
        <View mt={3}>
          <MapPin size={14} color={colors.charcoal70} />
        </View>
        <Text flex={1} fontSize={14} color="charcoal70" text="left">
          {address.addressLine}
          {'\n'}
          {formatArea(address)}
        </Text>
      </XStack>

      <XStack items="center" flexWrap="wrap" gap={16} pt={10}>
        {!address.isDefault && (
          <Button variant="outline" size="sm" onPress={onMakeDefault}>
            Set as default
          </Button>
        )}
        <View flex={1} />
        <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Edit address of ${address.recipientName}`} hitSlop={8}>
          <XStack items="center" gap={4}>
            <Pencil size={14} color={colors.charcoal70} />
            <Text fontSize={14} fontWeight="600" color="charcoal70">
              Edit
            </Text>
          </XStack>
        </Pressable>
        <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel={`Delete address of ${address.recipientName}`} hitSlop={8}>
          <XStack items="center" gap={4}>
            <Trash2 size={14} color={colors.red600} />
            <Text fontSize={14} fontWeight="600" color="red600">
              Delete
            </Text>
          </XStack>
        </Pressable>
      </XStack>
    </YStack>
  );
}
