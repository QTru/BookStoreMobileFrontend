import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TamaguiProvider } from 'tamagui';
import { tamaguiConfig } from '../../tamagui.config';
import { hydrateStore, store } from '@/store';
import { useSessionRefresh } from '@/features/auth/hooks/useSessionRefresh';
import Toaster from '@/components/common/Toaster/Toaster';
import CartMergeDialog from '@/features/cart/components/CartMergeDialog/CartMergeDialog';
import { colors } from '@/styles/colors';

void SplashScreen.preventAutoHideAsync();

/** Hooks that need the Redux Provider above them. */
function AppShell() {
  useSessionRefresh();

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }} />
      <CartMergeDialog />
      <Toaster />
    </>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateStore()
      .catch(() => undefined)
      .finally(() => {
        setReady(true);
        void SplashScreen.hideAsync();
      });
  }, []);

  if (!ready) return null;

  return (
    <Provider store={store}>
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <SafeAreaProvider>
          <AppShell />
        </SafeAreaProvider>
      </TamaguiProvider>
    </Provider>
  );
}
