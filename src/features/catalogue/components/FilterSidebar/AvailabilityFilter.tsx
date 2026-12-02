import { Pressable, Switch, Text, View } from 'react-native';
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
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ fontSize: 14, color: colors.charcoal }}>{label}</Text>
      <Switch
        value={checked}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.charcoal20, true: colors.forest }}
        thumbColor={colors.white}
      />
    </View>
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
    <View style={{ gap: 12 }}>
      <Toggle label="In stock only" checked={inStockOnly} onChange={onInStockChange} />
      <Toggle label="On sale only" checked={onSaleOnly} onChange={onSaleChange} />

      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 14, color: colors.charcoal60 }}>Language</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[null, ...languages].map((code) => {
            const active = language === code;
            return (
              <Pressable
                key={code ?? 'all'}
                onPress={() => onLanguageChange(code)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{
                  borderRadius: 999,
                  borderWidth: 1,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderColor: active ? colors.forest : colors.charcoal20,
                  backgroundColor: active ? colors.forest : 'transparent',
                }}
              >
                <Text style={{ fontSize: 13, color: active ? colors.paper : colors.charcoal }}>
                  {code === null ? 'All' : languageLabel(code)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
