# Kế hoạch: Tamagui + Reanimated, axios-retry + RTK polling, khuyến nghị, Admin (không export)

Backend đã final: **không sửa backend**. Mọi endpoint cần dùng đều đã có (`/api/events`, `/api/recommendations/*`, `/api/admin/*`).

## 1. Hiện trạng (đã khảo sát)
- 234 file trong `src/`. Toàn bộ màn khách hàng và Admin **đã được chuyển sang React Native** nhưng viết bằng `View/Text/Pressable` + style inline + `colors` (`styles/colors.ts`). Chỉ 1 file dùng `tamagui` (`app/_layout.tsx`, chỉ để bọc Provider), 1 file dùng `react-native-reanimated`. Phần giao diện chưa dùng Tamagui thật.
- `tamagui.config.ts` đang là `defaultConfig` của `@tamagui/config/v6`, **chưa có màu thương hiệu**, chưa có driver animation.
- Tầng dữ liệu: `services/api.ts` (axios chung), `axiosBaseQuery.ts`, `baseApi.ts` (`refetchOnFocus/Reconnect` qua `AppState`). **Chưa có retry.** Polling mới chỉ có ở catalogue (`CATALOGUE_POLL_MS = 60s`, `skipPollingIfUnfocused`).
- Admin có sẵn 13 màn nhưng `CLAUDE.md` ghi Shipments/Stock receipts **chưa được rà soát**. Có `ExportButton` + `download.ts` ở Dashboard, Orders, Products, StockReceiptDetail: **sẽ bị gỡ** (theo yêu cầu bỏ xls/pdf).
- Chưa có tracking và khuyến nghị trên mobile (web đã có: `features/tracking`, `features/recommendations`).
- Git: có ~54 file đang sửa chưa commit → gom vào commit mốc P00 (xem mục 3).

## 2. Quyết định thiết kế
**Tamagui**
- Đặt màu thương hiệu (paper, forest, charcoal, accent, red/green/amber...) thành **token + theme** trong `tamagui.config.ts`; font serif cho tiêu đề. `styles/colors.ts` giữ lại làm lớp tương thích trong lúc chuyển, **xóa ở cuối**.
- Viết lại **bộ component chung một lần** (Giai đoạn 0) bằng Tamagui (`Button`, `Input`, `Sheet`, `Card`, `Badge`...) giữ **nguyên API props** như `CLAUDE.md` đã mô tả, nên các màn dùng chúng không phải sửa lại logic. Từ đó mỗi màn chỉ cần đổi phần bố cục sang `YStack/XStack/Text` + token.
- Không bật Tamagui compiler/optimizing plugin (runtime là đủ, ít rủi ro với Expo 58/RN 0.88). Giữ `lucide-react-native`.
- Cú pháp Tamagui v3 (token không có `$`) như đã ghi trong `CLAUDE.md`.

**Reanimated (vừa đủ, không lố)** — dùng qua driver `@tamagui/animations-reanimated` (`npx expo install` / dev build) và `useAnimatedStyle` ở vài chỗ:
1. Hiệu ứng nhấn nút/thẻ (scale 0.97) và đổi trạng thái.
2. Bottom sheet/modal trượt lên + backdrop mờ dần (Tamagui `Sheet`).
3. Skeleton shimmer; danh sách xuất hiện (fade/slide nhẹ, chỉ 12 phần tử đầu).
4. Toast trượt vào/ra; badge giỏ hàng nảy khi đổi số; nút tim wishlist "pop".
5. Biểu đồ Admin: cột/đường vẽ dần khi vào màn hình.
Không làm: animation chuyển màn tùy biến, parallax, gesture phức tạp.

**axios-retry kết hợp RTK polling**
- Cài `axios-retry` gắn vào instance trong `services/api.ts`:
  - Chỉ retry **GET/HEAD** và `POST /api/events` (idempotent nhờ `event_id`); **không retry** các mutation khác (checkout, thanh toán, đổi mật khẩu...), tránh tạo trùng.
  - Điều kiện: lỗi mạng (không có response), `429`, `502/503/504` (tôn trọng `Retry-After`). **Không retry** `4xx` khác, đặc biệt `401` (để `axiosBaseQuery` đăng xuất như hiện nay).
  - 3 lần, backoff mũ có jitter (~0.5s → 1s → 2s), tổng < chu kỳ polling nhỏ nhất, để một vòng polling không chồng lên vòng sau. Kiểm tra `signal` bị abort (RTK hủy khi đổi tham số) thì **dừng retry**.
- RTK Query giữ vai trò **lịch làm mới** (polling, refetch khi foreground/online); axios-retry lo **thất bại tạm thời trong một lần gọi**. Không bọc thêm `retry()` của RTK để tránh nhân đôi.
- Khi polling vẫn lỗi sau retry: RTK giữ `data` cũ → hiển thị dữ liệu cũ + dải "Không thể cập nhật · Thử lại" (`ErrorBanner` có `onRetry`), không xóa màn hình.
- Thêm `@react-native-community/netinfo` (`expo install`): nối vào `setupListeners` để `onOnline/onOffline`, **tạm dừng polling khi mất mạng** và refetch khi có lại.
- Hook `usePolling(intervalMs)` trả `{ pollingInterval, skipPollingIfUnfocused: true }` và về `0` khi màn **không focus** (tab vẫn mount) nhờ `useIsFocused`.
- Nơi bật polling: catalogue (60s, đã có), shelf Home/khuyến nghị (5 phút), danh sách + chi tiết đơn (30s, dừng khi đơn ở trạng thái cuối), **CheckoutPay** (5s cho trạng thái thanh toán, kết hợp đếm ngược), giỏ (khi focus lại), Admin Dashboard/Orders/Shipments (30s).

**Khuyến nghị + tracking (theo web)**
- Port `utils/clientIds` (AsyncStorage: `anonymousId` bền, `sessionId` mới mỗi lần mở app) và interceptor gắn `X-Anonymous-Id`, `X-Session-Id` vào mọi request.
- Port `features/tracking`: `tracker` gom lô gửi `POST /api/events` (5s hoặc 50 sự kiện; **flush khi app xuống background** bằng `AppState` thay cho `visibilitychange`; dùng axios thay `fetch keepalive`; Admin không bị tracking).
- Hooks RN: `useImpression` (dựa `onViewableItemsChanged` của FlatList), `useDwell` (focus/blur màn + `AppState`), `useReadingSession` (Reader).
- Port `features/recommendations`: `recommendationApi`, `RecommendedShelf` → `ForYouShelf` (Home) và `SimilarBooksShelf` (BookDetail), nhãn lý do, `requestId` để tính CTR.
- Sự kiện giỏ/wishlist/mua của tài khoản do backend tự ghi; khách chưa đăng nhập thì app báo `CART_ADD/REMOVE` (`trackGuestCart`).

## 3. Quy ước commit (mỗi giai đoạn = đúng 1 commit, chưa push)
- Mỗi giai đoạn chỉ đụng các file của giai đoạn đó, để commit nhỏ và dễ review/rollback. Một màn hình = một commit; phần dùng chung (component, retry, tracker) tách commit riêng, làm **trước** các màn dùng nó.
- Trước khi commit: `npx tsc --noEmit` và `npx expo lint` sạch, màn đó không còn `StyleSheet`/`import colors`, đã thử trên development build (với giai đoạn có giao diện). Chỉ `git add` đúng các file của giai đoạn (không `git add -A`).
- Thông điệp: `<type>(<phạm vi>): <mô tả ngắn>` với type `chore|feat|refactor|fix|docs`, ví dụ `refactor(ui): Tamagui Button, Badge, Skeleton`, `feat(data): axios-retry cho GET`. Thêm dòng `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- **Không push** (kể cả force). Tick `[x]` giai đoạn trong file này **trong cùng commit** của giai đoạn đó. Nếu commit sau phát hiện lỗi của commit trước thì tạo commit `fix(...)` mới, không sửa lịch sử.
- Các thay đổi chưa commit hiện có (khoảng 54 file) gom vào P00 trước khi làm gì khác.

## 4. Các giai đoạn
**Nền tảng**
- [x] P00 `chore: baseline` — commit nguyên trạng app đã chuyển RN + file kế hoạch này.
- [x] P01 `chore(deps)` — cài driver animation Reanimated cho Tamagui, `axios-retry`, `@react-native-community/netinfo` bằng `npx expo install`; kiểm tra `babel.config.js` (worklets của Reanimated 4), `expo-doctor`.
- [x] P02 `refactor(theme)` — `tamagui.config.ts`: token màu/space/radius, theme, font serif; `styles/colors.ts` thành shim đọc từ token.
- [x] P03 `refactor(ui)` — Button, Badge, Skeleton (shimmer), EmptyState, ErrorBanner, SectionCard bằng Tamagui, **giữ nguyên props**; có hiệu ứng nhấn. Đây là bước thử Tamagui 3.3.3/RN 0.88 trước khi làm tiếp.
- [x] P04 `refactor(ui)` — FormField, TextAreaField, SelectField, Checkbox, QuantityStepper.
- [x] P05 `refactor(ui)` — Modal (dialog + bottom Sheet trượt) và Toaster (trượt vào/ra).
- [x] P06 `refactor(ui)` — Screen, BookCover, StarRating, SearchBar, LoadMore, CartButton, `(tabs)/_layout.tsx` (badge giỏ nảy khi đổi số).

**Tầng dữ liệu**
- [x] P07 `feat(data)` — axios-retry trong `services/api.ts` theo quy tắc mục 2 (có abort signal, `Retry-After`).
- [x] P08 `feat(data)` — NetInfo trong `setupListeners`, hook `usePolling`, hằng số chu kỳ ở `config/env.ts`, mẫu "dữ liệu cũ + dải Thử lại".
- [x] P09 `feat(tracking)` — `utils/clientIds` (AsyncStorage) + interceptor `X-Anonymous-Id`/`X-Session-Id`.
- [x] P10 `feat(tracking)` — `types/tracking.types.ts`, `tracker` (gom lô, flush khi background), `configureTracker` trong `store/index.ts`.
- [x] P11 `feat(tracking)` — `events.ts`, hooks `useImpression`, `useDwell`, `useReadingSession`.
- [x] P12 `feat(reco)` — `types/recommendation.types.ts`, `recommendationApi`, nhãn lý do, `RecommendedShelf` (ForYou + Similar).

**Màn khách hàng** (mỗi màn một commit: giao diện Tamagui/Reanimated + polling + tracking của màn đó; đối chiếu file web tương ứng)
- [ ] P13 `refactor(login)` — Login + Register (mẫu chuẩn, `routeFieldError`).
- [ ] P14 `refactor(account)` — Account: hồ sơ, đổi mật khẩu, sổ địa chỉ.
- [ ] P15 `feat(home)` — Home + **ForYouShelf** + impression + polling shelf.
- [ ] P16 `refactor(catalogue)` — Catalogue, FilterDrawer = Sheet, SEARCH/FILTER/SORT, polling, impression/click.
- [ ] P17 `feat(book-detail)` — BookDetail + **SimilarBooksShelf** + `useDwell` (VIEW) + PurchaseBar + FormatPicker.
- [ ] P18 `refactor(wishlist)` — Wishlist (nút tim "pop").
- [ ] P19 `refactor(cart)` — Cart, VoucherPicker, CartMergeDialog, sự kiện giỏ của khách.
- [ ] P20 `refactor(checkout)` — Checkout.
- [ ] P21 `refactor(checkout)` — CheckoutPay: polling trạng thái thanh toán + đếm ngược.
- [x] P22 `refactor(orders)` — Orders (polling, cuộn vô hạn).
- [ ] P23 `refactor(orders)` — OrderDetail.
- [ ] P24 `refactor(library)` — Library, DownloadButton.
- [ ] P25 `feat(reader)` — Reader + Sample + `useReadingSession` (READ).

**Admin (không export)**
- [x] P26 `refactor(admin)` — gỡ export: xóa `ExportButton`, `download.ts`, các nút ở Dashboard/Orders/Products/StockReceiptDetail; bỏ phụ thuộc không còn dùng.
- [ ] P27 `refactor(admin)` — phần dùng chung: AdminUi, AdminList, ListControls, StatusChips, StatCard, useConfirm, NameDialog, DateField, PeriodPicker.
- [ ] P28 `refactor(admin)` — AdminMenu + AdminGuard + Dashboard + biểu đồ có animation + polling.
- [ ] P29 `refactor(admin)` — Orders (danh sách).
- [ ] P30 `refactor(admin)` — OrderDetail.
- [x] P31 `refactor(admin)` — Products (danh sách).
- [x] P32 `refactor(admin)` — ProductEdit/New + BookForm + VariantDialog.
- [x] P33 `refactor(admin)` — Categories.
- [x] P34 `refactor(admin)` — Accounts (danh sách).
- [x] P35 `refactor(admin)` — AccountDetail.
- [ ] P36 `refactor(admin)` — Suppliers + SupplierForm.
- [ ] P37 `refactor(admin)` — Shipments + ShipmentDialog (**chưa từng rà soát**, kiểm thử kỹ).
- [ ] P38 `refactor(admin)` — StockReceipts danh sách + chi tiết (**kiểm thử kỹ**).
- [ ] P39 `refactor(admin)` — StockReceipt tạo/sửa: ReceiptForm, "+ New supplier" (**kiểm thử kỹ**).

**Hoàn thiện**
- [ ] P40 `chore(cleanup)` — xóa shim `colors.ts` và code chết, rà lint toàn bộ, offline/empty/error, pull-to-refresh, safe area, trợ năng.
- [ ] P41 `docs` — cập nhật `CLAUDE.md` (trạng thái, Component API mới), chuẩn bị EAS build `development`/`preview`.

## 5. Kiểm thử mỗi giai đoạn
- Tĩnh: `tsc`, `expo lint`, `expo-doctor`.
- Chạy: development build trên emulator Android (`10.0.2.2:8080`) hoặc điện thoại thật; backend + DB + Redis đang chạy.
- Retry/polling: tắt backend giữa chừng → thấy dữ liệu cũ + dải lỗi + tự hồi phục; bật chế độ máy bay → polling dừng, có mạng lại thì refetch.
- Khuyến nghị: xem `user_events` có `surface`, `request_id`, 2 header id; `For you` đổi theo hành vi (dữ liệu seed synthetic có sẵn).
- Admin: tài khoản ADMIN; customer bị chặn bởi guard.

## 6. Rủi ro
- **Tamagui 3.3.3 + RN 0.88/Expo 58**: bản mới, ít tài liệu; GĐ 0 thử nhỏ trước (một `Button` + `Sheet` + animation) rồi mới viết hàng loạt.
- **Reanimated 4 + worklets** cần development build; Expo Go không đủ.
- **Quy mô**: ~25 giai đoạn, nên giao mỗi lần một giai đoạn theo mục "Cách làm việc" của `CLAUDE.md`.
- Admin Shipments/StockReceipts chưa kiểm thử: có thể phải sửa lỗi logic, không chỉ giao diện.
