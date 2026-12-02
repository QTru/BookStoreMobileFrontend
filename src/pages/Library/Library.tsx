import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BookOpen, BookOpenText, Headphones } from 'lucide-react-native';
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
            <View style={{ gap: 8 }}>
              <Button fullWidth onPress={() => router.push(loginPath('/library') as never)}>
                Log in to see your library
              </Button>
              <Button fullWidth variant="outline" onPress={() => router.push('/register?redirect=%2Flibrary' as never)}>
                Create an account
              </Button>
            </View>
          }
        />
      </Screen>
    );
  }
  return <LibraryContent />;
}

function LibraryContent() {
  const user = useAppSelector(selectUser);
  const { data, isLoading, isFetching, error, refetch } = useGetLibraryQuery(user?.id ?? 0, { skip: !user });
  const message = toQueryError(error)?.message;

  return (
    <Screen gap={16} onRefresh={() => void refetch()} refreshing={isFetching && !isLoading}>
      <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 26, fontWeight: '700', color: colors.charcoal }}>
        My library
      </Text>

      {isLoading ? (
        <View style={{ gap: 16 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={160} radius={8} />
          ))}
        </View>
      ) : message ? (
        <ErrorBanner message={message} onRetry={() => void refetch()} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Your library is empty"
          text="E-books and audiobooks you buy show up here once they are paid."
          action={<Button onPress={() => router.push('/catalogue')}>Browse books</Button>}
        />
      ) : (
        <View style={{ gap: 16 }}>
          {data.map((item) => (
            <LibraryCard key={item.variantId} item={item} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function LibraryCard({ item }: { item: LibraryItem }) {
  const audio = item.formatType === 'AUDIOBOOK';
  const percent = Math.round(item.progressPercent);
  const openBook = () => router.push(`/books/${item.slug}` as never);
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 14,
        padding: 14,
        borderRadius: 8,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.charcoal10,
      }}
    >
      <Pressable onPress={openBook} accessibilityRole="link" accessibilityLabel={item.title} style={{ width: 80 }}>
        <BookCover src={item.coverImageUrl} title={item.title} iconSize={24} style={{ width: 80, borderRadius: 4 }} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
        <View>
          <Text
            onPress={openBook}
            numberOfLines={3}
            accessibilityRole="header"
            style={{ fontFamily: serifFont, fontSize: 17, fontWeight: '700', lineHeight: 22, color: colors.charcoal }}
          >
            {item.title}
          </Text>
          <Text style={{ marginTop: 2, fontSize: 13, color: colors.charcoal60 }}>
            {audio ? 'Audiobook' : 'E-book'} · {item.fileFormat}
            {item.fileSizeBytes ? ` · ${formatFileSize(item.fileSizeBytes)}` : ''} · Added{' '}
            {dateFormat.format(new Date(item.grantedAt))}
          </Text>
        </View>

        {item.canReadOnline && (
          <View>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Reading progress"
              accessibilityValue={{ min: 0, max: 100, now: percent }}
              style={{ height: 6, overflow: 'hidden', borderRadius: 3, backgroundColor: colors.charcoal10 }}
            >
              <View style={{ height: 6, width: `${percent}%`, borderRadius: 3, backgroundColor: colors.forest }} />
            </View>
            <Text style={{ marginTop: 4, fontSize: 12, color: colors.charcoal60 }}>
              {item.lastReadAt ? `${percent}% read · page ${item.lastPosition ?? 1}` : 'Not started yet'}
            </Text>
          </View>
        )}

        <View style={{ gap: 8 }}>
          {item.canReadOnline ? (
            <Button
              size="sm"
              icon={<BookOpenText size={16} color={colors.white} />}
              onPress={() => router.push(`/read/${item.variantId}` as never)}
            >
              {item.lastReadAt ? 'Continue reading' : 'Read'}
            </Button>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {audio && <Headphones size={16} color={colors.charcoal50} />}
              <Text style={{ flex: 1, fontSize: 13, color: colors.charcoal50 }}>
                Online {audio ? 'listening' : 'reading'} is not available for this format yet
              </Text>
            </View>
          )}
          {item.allowDownload ? (
            <DownloadButton item={item} />
          ) : (
            item.canReadOnline && <Text style={{ fontSize: 12, color: colors.charcoal50 }}>Read online only</Text>
          )}
          {item.downloaded && (
            <View style={{ alignSelf: 'flex-start' }}>
              <Badge>Downloaded</Badge>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
