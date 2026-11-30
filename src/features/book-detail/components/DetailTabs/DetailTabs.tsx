import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Text, View, XStack } from 'tamagui';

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
      <XStack role={'tablist' as never} rounded={10} bg="charcoal10" p={3}>
        {tabs.map((tab) => {
          const selected = tab.id === active?.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => onChange(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={{ flex: 1 }}
            >
              <View items="center" rounded={8} py={8} bg={selected ? 'white' : 'transparent'}>
                <Text numberOfLines={1} fontSize={13} fontWeight="600" color={selected ? 'charcoal' : 'charcoal60'}>
                  {tab.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </XStack>
      <Animated.View key={active?.id} entering={FadeIn.duration(180)}>
        <View py={16}>{active?.content}</View>
      </Animated.View>
    </View>
  );
}
