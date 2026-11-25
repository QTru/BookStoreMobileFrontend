import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { BookOpen, BookOpenText, Headphones } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import { useAppSelector } from '@/store/hooks';
import { selectIsLoggedIn, selectUser } from '@/features/auth/authSlice';
import { loginPath } from '@/features/auth/hooks/useRequireAuth';
import Screen from '@/components/common/Screen/Screen';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import Button from '@/components/common/Button/Button';
import Badge from '@/components/common/Badge/Badge';
import BookCover from '@/components/common/BookCover/BookCover';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import DownloadButton from '@/features/library/components/DownloadButton/DownloadButton';
import { useGetLibraryQuery } from '@/features/library/services/libraryApi';
import { toQueryError } from '@/services/axiosBaseQuery';
import { formatFileSize } from '@/features/book-detail/bookDetailLabels';
import type { LibraryItem } from '@/types/library.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** My library (tab): the e-books and audiobooks the customer owns. Guests get a log-in prompt. */
export default function Library() {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);

  if (!isLoggedIn) {
    return (
      <Screen>
        <EmptyState
          icon={BookOpen}
          title="Your library"
          text="Log in to see the e-books and audiobooks you own."
          action={
            <YStack gap={8}>
              <Button fullWidth onPress={() => router.push(loginPath('/library') as never)}>
                Log in to see your library
              </Button>
              <Button fullWidth variant="outline" onPress={() => router.push('/register?redirect=%2Flibrary' as never)}>
                Create an account
              </Button>
            </YStack>
          }
        />
      </Screen>
    );
  }
  return <LibraryContent />;
}

function LibraryContent() {
  const user = useAppSelector(selectUser);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetLibraryQuery(user?.id ?? 0, { skip: !user });
  const message = toQueryError(error)?.message;

  return (
    <Screen gap={16} onRefresh={() => void refetch()} refreshing={isFetching && !isLoading}>
      <Text role="heading" fontSize={26} fontWeight="700" color="charcoal" text="left" style={{ fontFamily: serifFont }}>
        My library
      </Text>
      <StaleBanner show={isError && data !== undefined} onRetry={() => void refetch()} />

      {isLoading ? (
        <YStack gap={16}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={160} radius={8} />
          ))}
        </YStack>
      ) : message && !data ? (
        <ErrorBanner message={message} onRetry={() => void refetch()} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Your library is empty"
          text="E-books and audiobooks you buy show up here once they are paid."
          action={<Button onPress={() => router.push('/catalogue')}>Browse books</Button>}
        />
      ) : (
        <YStack gap={16}>
          {data.map((item, i) =>
            i < 10 ? (
              <Animated.View key={item.variantId} entering={FadeInDown.duration(220).delay(i * 30)}>
                <LibraryCard item={item} />
              </Animated.View>
            ) : (
              <LibraryCard key={item.variantId} item={item} />
            ),
          )}
        </YStack>
      )}
    </Screen>
  );
}

function LibraryCard({ item }: { item: LibraryItem }) {
  const audio = item.formatType === 'AUDIOBOOK';
  const percent = Math.round(item.progressPercent);
  const openBook = () => router.push(`/books/${item.slug}` as never);
  return (
    <XStack gap={14} p={14} rounded={8} bg="white" borderWidth={1} borderColor="charcoal10">
      <PressableScale onPress={openBook} accessibilityRole="link" accessibilityLabel={item.title} style={{ width: 80 }}>
        <BookCover src={item.coverImageUrl} title={item.title} iconSize={24} style={{ width: 80, borderRadius: 4 }} />
      </PressableScale>
      <YStack flex={1} minW={0} gap={8}>
        <View>
          <Text
            onPress={openBook}
            numberOfLines={3}
            role="heading"
            fontSize={17}
            fontWeight="700"
            lineHeight={22}
            color="charcoal"
            text="left"
            style={{ fontFamily: serifFont }}
          >
            {item.title}
          </Text>
          <Text mt={2} fontSize={13} color="charcoal60" text="left">
            {audio ? 'Audiobook' : 'E-book'} · {item.fileFormat}
            {item.fileSizeBytes ? ` · ${formatFileSize(item.fileSizeBytes)}` : ''} · Added{' '}
            {dateFormat.format(new Date(item.grantedAt))}
          </Text>
        </View>

        {item.canReadOnline && (
          <View>
            <View
              role="progressbar"
              aria-label="Reading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              h={6}
              overflow="hidden"
              rounded={3}
              bg="charcoal10"
            >
              <View h={6} w={`${percent}%` as never} rounded={3} bg="forest" />
            </View>
            <Text mt={4} fontSize={12} color="charcoal60" text="left">
              {item.lastReadAt ? `${percent}% read · page ${item.lastPosition ?? 1}` : 'Not started yet'}
            </Text>
          </View>
        )}

        <YStack gap={8}>
          {item.canReadOnline ? (
            <Button
              size="sm"
              icon={<BookOpenText size={16} color={colors.white} />}
              onPress={() => router.push(`/read/${item.variantId}` as never)}
            >
              {item.lastReadAt ? 'Continue reading' : 'Read'}
            </Button>
          ) : (
            <XStack items="center" gap={6}>
              {audio && <Headphones size={16} color={colors.charcoal50} />}
              <Text flex={1} fontSize={13} color="charcoal50" text="left">
                Online {audio ? 'listening' : 'reading'} is not available for this format yet
              </Text>
            </XStack>
          )}
          {item.allowDownload ? (
            <DownloadButton item={item} />
          ) : (
            item.canReadOnline && (
              <Text fontSize={12} color="charcoal50" text="left">
                Read online only
              </Text>
            )
          )}
          {item.downloaded && (
            <View self="flex-start">
              <Badge>Downloaded</Badge>
            </View>
          )}
        </YStack>
      </YStack>
    </XStack>
  );
}
