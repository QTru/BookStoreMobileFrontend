import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import SearchBar from '@/components/common/SearchBar/SearchBar';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

export default function HeroSection() {
  return (
    <View style={{ borderRadius: 16, backgroundColor: colors.forest, paddingHorizontal: 20, paddingVertical: 28 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', letterSpacing: 2, textTransform: 'uppercase', color: colors.accent }}>
        Online bookstore
      </Text>
      <Text style={{ marginTop: 10, fontFamily: serifFont, fontSize: 32, fontWeight: '700', lineHeight: 38, color: colors.paper }}>
        Find your next favourite read
      </Text>
      <Text style={{ marginTop: 12, fontSize: 15, lineHeight: 22, color: colors.paper70 }}>
        Thousands of titles in print, e-book and audiobook, delivered to your door or straight to your device.
      </Text>
      <View style={{ marginTop: 20 }}>
        <SearchBar variant="hero" />
      </View>
      <Pressable
        onPress={() => router.push('/catalogue' as never)}
        accessibilityRole="link"
        style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}
      >
        <Text style={{ fontWeight: '600', color: colors.paper }}>Browse the catalogue</Text>
        <ArrowRight size={18} color={colors.paper} />
      </Pressable>
    </View>
  );
}
