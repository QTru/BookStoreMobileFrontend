import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import SearchBar from '@/components/common/SearchBar/SearchBar';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { catalogueLink } from '@/features/catalogue/hooks/useCatalogueFilters';
import { trackSearch } from '@/features/tracking';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

export default function HeroSection() {
  // A finished search is reported, then the catalogue opens on it (what SearchBar does by default).
  const handleSearch = (q: string) => {
    trackSearch(q, 'submit');
    router.push(catalogueLink({ q }).to as never);
  };

  return (
    <YStack rounded={16} bg="forest" px={20} py={28}>
      <Text fontSize={12} fontWeight="600" letterSpacing={2} textTransform="uppercase" color="accent">
        Online bookstore
      </Text>
      <Text mt={10} style={{ fontFamily: serifFont }} lineHeight={1.19} fontSize={32} fontWeight="700" color="paper">
        Find your next favourite read
      </Text>
      <Text lineHeight={1.47} mt={12} fontSize={15} color="paper70">
        Thousands of titles in print, e-book and audiobook, delivered to your door or straight to your device.
      </Text>
      <View mt={20}>
        <SearchBar variant="hero" onSubmit={handleSearch} />
      </View>
      <PressableScale onPress={() => router.push('/catalogue' as never)} accessibilityRole="link" style={{ marginTop: 18, alignSelf: 'flex-start' }}>
        <XStack items="center" gap={8}>
          <Text fontWeight="600" color="paper">
            Browse the catalogue
          </Text>
          <ArrowRight size={18} color={colors.paper} />
        </XStack>
      </PressableScale>
    </YStack>
  );
}
