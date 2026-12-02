import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Search } from 'lucide-react-native';
import { colors } from '@/styles/colors';

interface SearchBarProps {
  /** 'hero' is the larger field on the home screen. */
  variant?: 'header' | 'hero';
  /** Overrides the default navigation to `/catalogue?q=...`. */
  onSubmit?: (query: string) => void;
}

const STYLES = {
  header: { padding: 10, font: 15, icon: 18 },
  hero: { padding: 14, font: 17, icon: 22 },
} as const;

export default function SearchBar({ variant = 'header', onSubmit }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const style = STYLES[variant];

  const submit = () => {
    const q = query.trim();
    if (!q) return;
    if (onSubmit) onSubmit(q);
    else router.push(`/catalogue?q=${encodeURIComponent(q)}` as never);
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.charcoal10,
        paddingLeft: 16,
      }}
    >
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={submit}
        returnKeyType="search"
        placeholder="Search books, authors..."
        placeholderTextColor={colors.charcoal50}
        accessibilityLabel="Search books"
        style={{ flex: 1, paddingVertical: style.padding, fontSize: style.font, color: colors.charcoal }}
      />
      <Pressable onPress={submit} accessibilityRole="button" accessibilityLabel="Search" style={{ padding: 12 }}>
        <Search size={style.icon} color={colors.forest} />
      </Pressable>
    </View>
  );
}
