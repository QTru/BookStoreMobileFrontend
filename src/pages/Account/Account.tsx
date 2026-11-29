import { Text, View, XStack, YStack } from 'tamagui';
import { router } from 'expo-router';
import { ChevronRight, Heart, LogOut, Package, ShieldCheck, UserRound } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { logout, selectIsLoggedIn, selectUser } from '@/features/auth/authSlice';
import { loginPath } from '@/features/auth/hooks/useRequireAuth';
import ProfileSection from '@/features/account/components/ProfileSection/ProfileSection';
import AddressBook from '@/features/account/components/AddressBook/AddressBook';
import ChangePasswordSection from '@/features/account/components/ChangePasswordSection/ChangePasswordSection';
import Screen from '@/components/common/Screen/Screen';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import Button from '@/components/common/Button/Button';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

const memberSince = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

const LINKS = [
  { label: 'My orders', href: '/orders', icon: Package },
  { label: 'Wishlist', href: '/wishlist', icon: Heart },
] as const;

/** My account (tab): profile, links to orders / wishlist, address book, password, log out. */
export default function Account() {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);

  // The Account tab is always reachable, so guests get a sign-in prompt here instead of a redirect.
  if (!isLoggedIn) {
    return (
      <Screen>
        <EmptyState
          icon={UserRound}
          title="Your account"
          text="Log in to see your orders, wishlist and saved addresses."
          action={
            <YStack gap={8}>
              <Button fullWidth onPress={() => router.push(loginPath('/account') as never)}>
                Log in
              </Button>
              <Button fullWidth variant="outline" onPress={() => router.push('/register?redirect=%2Faccount' as never)}>
                Create an account
              </Button>
            </YStack>
          }
        />
      </Screen>
    );
  }
  return <AccountContent />;
}

function AccountContent() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  if (!user) return null;

  const handleLogout = () => {
    // byUser: Protected screens then go home instead of to the login screen.
    dispatch(logout({ byUser: true }));
    dispatch(showToast({ message: 'You have been logged out. Your cart is still here.' }));
  };

  return (
    <Screen gap={16}>
      <XStack items="center" gap={14}>
        <View w={56} h={56} rounded={28} items="center" justify="center" bg="accent">
          <Text fontSize={18} fontWeight="700" color="white">
            {initials(user.fullName)}
          </Text>
        </View>
        <View flex={1}>
          <Text numberOfLines={1} role="heading" style={{ fontFamily: serifFont }} fontSize={24} fontWeight="700" color="charcoal">
            {user.fullName}
          </Text>
          <Text numberOfLines={2} fontSize={13} color="charcoal60">
            {user.email} · Member since {memberSince(user.createdAt)}
            {user.role === 'ADMIN' && ' · Administrator'}
          </Text>
        </View>
      </XStack>

      <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" overflow="hidden">
        {LINKS.map(({ label, href, icon: Icon }, i) => (
          <PressableScale key={href} onPress={() => router.push(href as never)} accessibilityRole="link" pressedScale={0.99}>
            <XStack items="center" gap={12} p={14} borderTopWidth={i === 0 ? 0 : 1} borderTopColor="charcoal10">
              <Icon size={18} color={colors.forest} />
              <Text flex={1} fontSize={15} fontWeight="600" color="charcoal" text="left">
                {label}
              </Text>
              <ChevronRight size={18} color={colors.charcoal50} />
            </XStack>
          </PressableScale>
        ))}
      </YStack>

      {user.role === 'ADMIN' && (
        <Button fullWidth onPress={() => router.push('/admin' as never)} icon={<ShieldCheck size={18} color={colors.white} />}>
          Admin panel
        </Button>
      )}

      {/* Keyed by account so forms reset if a different user signs in. */}
      <ProfileSection key={`profile-${user.id}`} user={user} />
      <AddressBook key={`addresses-${user.id}`} user={user} />
      <ChangePasswordSection key={`password-${user.id}`} />

      <Button variant="outline" fullWidth onPress={handleLogout} icon={<LogOut size={18} color={colors.charcoal} />}>
        Log out
      </Button>
    </Screen>
  );
}
