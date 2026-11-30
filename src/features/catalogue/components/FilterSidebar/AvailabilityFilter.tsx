import { Switch } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { colors } from '@/styles/colors';
import { languageLabel } from '../../catalogueLabels';

interface AvailabilityFilterProps {
  inStockOnly: boolean;
  onSaleOnly: boolean;
  language: string | null;
  languages: string[];
  onInStockChange: (inStockOnly: boolean) => void;
  onSaleChange: (onSaleOnly: boolean) => void;
  onLanguageChange: (language: string | null) => void;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <XStack items="center" justify="space-between" gap={12}>
      <Text fontSize={14} color="charcoal">
        {label}
      </Text>
      <Switch
        value={checked}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.charcoal20, true: colors.forest }}
        thumbColor={colors.white}
      />
    </XStack>
  );
}

export default function AvailabilityFilter({
  inStockOnly,
  onSaleOnly,
  language,
  languages,
  onInStockChange,
  onSaleChange,
  onLanguageChange,
}: AvailabilityFilterProps) {
  return (
    <YStack gap={12}>
      <Toggle label="In stock only" checked={inStockOnly} onChange={onInStockChange} />
      <Toggle label="On sale only" checked={onSaleOnly} onChange={onSaleChange} />

      <YStack gap={4}>
        <Text fontSize={14} color="charcoal60">
          Language
        </Text>
        <XStack flexWrap="wrap" gap={8}>
          {[null, ...languages].map((code) => {
            const active = language === code;
            return (
              <PressableScale
                key={code ?? 'all'}
                onPress={() => onLanguageChange(code)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <XStack
                  rounded={999}
                  borderWidth={1}
                  px={12}
                  py={6}
                  borderColor={active ? 'forest' : 'charcoal20'}
                  bg={active ? 'forest' : 'transparent'}
                >
                  <Text fontSize={13} color={active ? 'paper' : 'charcoal'}>
                    {code === null ? 'All' : languageLabel(code)}
                  </Text>
                </XStack>
              </PressableScale>
            );
          })}
        </XStack>
      </YStack>
    </YStack>
  );
}
