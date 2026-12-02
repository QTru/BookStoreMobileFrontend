import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors } from '@/styles/colors';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

interface DetailTabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

/** Segmented control (Description / Details / Reviews) with the active tab's content below it. */
export default function DetailTabs({ tabs, activeId, onChange }: DetailTabsProps) {
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderRadius: 10, backgroundColor: colors.charcoal10, padding: 3 }}>
        {tabs.map((tab) => {
          const selected = tab.id === active?.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => onChange(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={{
                flex: 1,
                alignItems: 'center',
                borderRadius: 8,
                paddingVertical: 8,
                backgroundColor: selected ? colors.white : 'transparent',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: selected ? colors.charcoal : colors.charcoal60 }}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ paddingVertical: 16 }}>{active?.content}</View>
    </View>
  );
}
