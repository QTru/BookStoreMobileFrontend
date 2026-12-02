@AGENTS.md

# BookStoreMobileFrontend — kế hoạch chuyển từ React web sang React Native

Ứng dụng di động của cửa hàng sách, gọi cùng backend Spring Boot (`../BookStoreBackend`, cổng 8080) với web (`../BookStoreFrontend`).
Làm **app khách hàng trước**. Admin sẽ làm sau (hiện chưa chuyển, xem Giai đoạn 7).

## Trạng thái hiện tại
- `src/` hiện là bản **sao nguyên văn từ web** (còn `react-router-dom`, `className` Tailwind, `localStorage`, `window`, `import.meta.env`, thư mục `Admin`...). Nó chưa chạy được trên RN. Việc cần làm là chuyển dần từng phần theo kế hoạch dưới đây.
- `App.tsx` và `index.ts` ở thư mục gốc vẫn là mẫu Expo. Điểm vào thật sẽ là Expo Router (`src/app/`).
- Đã cài: Expo 58, RN 0.88, Tamagui (thay Tailwind), `@react-native-async-storage/async-storage`, `expo-secure-store`, `lucide-react-native` (+ `react-native-svg`), Redux Toolkit/RTK Query, axios.

## Quyết định đã chốt
| Vấn đề | Web | Mobile |
|---|---|---|
| Giao diện | Tailwind (`className`) | **Tamagui** (`YStack`, `XStack`, `Text`, `Button`, token/theme) |
| Điều hướng | react-router-dom | **Expo Router** (`src/app/`, theo AGENTS.md) |
| Phiên đăng nhập (token) | local/sessionStorage | **expo-secure-store** |
| Giỏ khách, voucher, cờ giao diện | localStorage | **AsyncStorage** |
| Icon | lucide-react | lucide-react-native |
| Biến môi trường | `import.meta.env.VITE_*` | `process.env.EXPO_PUBLIC_*` |
| Phiên bản Tamagui | — | `tamagui` và `@tamagui/config` **3.3.3 là bản `latest` thật trên npm** (đã kiểm tra); giữ nguyên, không hạ cấp. Đọc docs v3 ở Giai đoạn 0 (cài đặt, babel/metro, provider) trước khi viết code |
| Đọc PDF | pdfjs-dist | WebView hoặc `react-native-pdf` (cần development build); quyết định ở Giai đoạn 5 |

Bảng ánh xạ thẻ: `div→View/YStack/XStack`, `p/span/h1→Text`, `button→Button/Pressable`, `input→Input/TextInput`, `img→Image`, danh sách `map→FlatList`, `a/Link→Link của expo-router`, `window.open→Linking`.

## Quy tắc khi chuyển
1. **Không viết lại** những gì dùng lại được: `types/*`, `services/*` (RTK Query), `store/slices`, `features/*/…Slice|…Api|…Validation|…Sync`, `utils/*`, nhãn và hàm format. Chỉ sửa chỗ chạm API của trình duyệt.
2. Mỗi lần chuyển **một** màn hình hoặc một tính năng. Dùng `pages/Login` làm mẫu chuẩn, các màn sau làm theo mẫu đó.
3. Không dùng `className`. Không `document.*`/`window.*`. Không `<div>`/`<span>` trong code đã chuyển.
4. Tên file, thư mục, quy ước đặt tên giữ như web để dễ đối chiếu (xem `../BookStoreFrontend/src`).
5. Layer chung với backend giữ nguyên: DTO là record, lỗi 409/400 có `parameter` (`routeFieldError` ở web) → gắn lỗi vào đúng ô nhập.
6. Mỗi giai đoạn xong phải chạy `npx tsc --noEmit` và `npx expo lint` sạch. Không chụp ảnh màn hình để kiểm tra khi tsc đủ.
7. Thư viện native mới: luôn `npx expo install <pkg>`. Cái nào cần native code thì ghi chú "cần development build".
8. Admin chưa làm: không sửa, không xóa; chỉ loại khỏi build (xem Giai đoạn 0).

## Các điểm chạm trình duyệt cần xử lý (đã khảo sát)
- `src/config/env.ts`: `import.meta.env.VITE_API_BASE_URL` → `process.env.EXPO_PUBLIC_API_BASE_URL`. Mặc định **không** là `localhost`: Android emulator dùng `http://10.0.2.2:8080`, thiết bị thật dùng IP LAN của máy chạy backend. (Android cần cho phép cleartext HTTP khi dev; kiểm tra docs Expo.)
- `src/features/auth/authStorage.ts`: dùng local/sessionStorage đồng bộ. Cần bản **bất đồng bộ** bằng SecureStore (lưu token + hạn + user). Bỏ khái niệm sessionStorage: "Remember me" trên mobile = có lưu hay không.
- `src/features/cart/cartStorage.ts`: AsyncStorage (bất đồng bộ) cho giỏ và voucher của khách.
- `src/store/index.ts`: hiện nạp `loadAuth()` và `loadCart()` **đồng bộ** làm `preloadedState`, và có `window.addEventListener('storage')` đồng bộ nhiều tab. Trên mobile phải: khởi tạo store rỗng → hydrate bất đồng bộ lúc khởi động (màn hình splash/`SplashScreen` đến khi xong) → rồi mới `accountCartRequested()`. Bỏ listener `storage` (không có nhiều tab).
- `src/features/cart/cartSync.ts`: `refreshCartOnFocus` dựa vào `window` focus → thay bằng `AppState` (khi app trở lại foreground). `setupListeners` của RTK Query cũng cần `refetchOnFocus` qua `AppState`.
- `src/utils/safeRedirect.ts`, `ProtectedRoute`/`AdminRoute`: thay bằng nhóm route và `Redirect` của expo-router (guard trong `_layout.tsx`).
- Các file chạm `window`/`document` (ngoài admin): `Toaster`, `Header/AccountMenu`, `FormatPicker`, `VoucherPicker`, `FilterDrawer`, `usePaymentCountdown`, `PdfReader`, `libraryFiles`, và các trang BookDetail, Checkout, CheckoutPay, Library, OrderDetail, Orders.
- `src/styles/globals.css`, `main.tsx`, `src/App.tsx`, `src/routes/*`: bỏ, thay bằng Tamagui provider + Expo Router.

## Cấu trúc đích (giữ cấu trúc web, thêm `app/`)
```
src/
  app/                      # Expo Router: chỉ chứa route mỏng, import từ pages/
    _layout.tsx             # TamaguiProvider + Redux Provider + hydrate + Toaster
    (tabs)/                 # Home, Catalogue, Cart, Library, Account
    books/[slug].tsx
    login.tsx  register.tsx
    checkout/index.tsx  checkout/pay/[code].tsx
    orders/index.tsx  orders/[code].tsx
    wishlist.tsx  reader/[id].tsx
  pages/  components/  features/  services/  store/  types/  utils/  config/
tamagui.config.ts           # token màu/font lấy từ theme web (charcoal...), chỉ khai báo một lần
```

## Ghi chú kỹ thuật đã xác nhận (Giai đoạn 0)
- **Cú pháp Tamagui v3**: token **không** có `$`: `gap="2"`, `bg="background"`, `color="color-10"`; prop bố cục kiểu mới (`items`, `justify`, `bg`). Config: `@tamagui/config/v6`. Không dùng compiler/Metro plugin ở giai đoạn này (chạy runtime vẫn đủ).
- `package.json` có `overrides: { react: "$react" }` để mọi gói Tamagui dùng đúng một bản React. Nếu `expo-doctor` báo trùng `react`, xóa `node_modules` + `package-lock.json` rồi `npm install`.
- `tsconfig.json` đang `exclude` các thư mục web chưa chuyển (`src/pages|features|components|routes|store|services|utils|styles|types`, `main.tsx`, `App.tsx`). **Khi chuyển xong một thư mục, bỏ nó khỏi `exclude`.**
- `eas.json` có 3 profile: development / preview / production. API dev đặt qua `EXPO_PUBLIC_API_BASE_URL` (xem `.env.example`; file `.env.local` không commit).

## Trạng thái (cập nhật sau khi chuyển xong giai đoạn 1-5)
Đã chuyển và qua `tsc` sạch, `expo-doctor` 20/20, `expo export --platform android` thành công: tầng dữ liệu, nền giao diện, Login/Register/Account, Home, Catalogue, BookDetail, Cart, Wishlist, Checkout, CheckoutPay, Orders, OrderDetail, Library, Reader (WebView + pdf.js). **Chưa chạy thử trên thiết bị nào**: bước tiếp theo là build development bằng EAS và sửa lỗi runtime. Còn thiếu: link "Read a sample" trên BookDetail (route `/sample/[variantId]` đã có, truyền `title`, `slug` qua params), thao tác viết review (backend chưa có endpoint), Admin (giai đoạn 7). Lint còn lỗi chỉ ở thư mục Admin (đang bị loại khỏi tsc).

## Kế hoạch theo giai đoạn
**Giai đoạn 0. Nền tảng**
- [x] `tamagui.config.ts`, `TamaguiProvider`, theme sáng (màu lấy từ `../BookStoreFrontend/src/styles/globals.css`); cấu hình babel/metro nếu Tamagui yêu cầu (đọc docs đúng phiên bản).
- [x] Expo Router: cài `expo-router` và các phụ thuộc, đổi `main` trong `package.json`, xóa `App.tsx`/`index.ts` mẫu, `scheme` trong `app.json`.
- [x] Bí danh `@/` trong `tsconfig.json`; `config/env.ts`.
- [x] Admin tạm hoãn: **không xóa**, nhưng đưa `src/pages/Admin`, `src/features/admin`, `AdminLayout` ra khỏi `src/app/` (không có route nào trỏ tới) để `tsc` không bị lỗi do chúng; nếu tsc vẫn vướng thì loại trừ chúng trong `tsconfig.json` (`exclude`) cho đến Giai đoạn 7.

**Giai đoạn 1. Tầng dữ liệu**
- [x] `services/*` (axiosBaseQuery, baseApi): sửa chỗ lấy token/URL, giữ nguyên endpoint.
- [x] `authStorage` → SecureStore (async), `cartStorage` → AsyncStorage (async).
- [x] `store/index.ts` hydrate bất đồng bộ; `AppState` thay `window` focus; bỏ listener `storage`.
- [x] Toaster (toastSlice giữ nguyên, UI chuyển Tamagui).

**Giai đoạn 2. Mẫu và luồng tài khoản**: Login (làm mẫu chuẩn) → Register → guard route → Account (hồ sơ, đổi mật khẩu, sổ địa chỉ).

**Giai đoạn 3. Mua sắm**: Home → Catalogue (FilterDrawer thành bottom sheet) → BookDetail (FormatPicker) → Wishlist → Cart (VoucherPicker, gộp giỏ khách → tài khoản).

**Giai đoạn 4. Thanh toán và đơn hàng**: Checkout → CheckoutPay (đếm ngược `usePaymentCountdown`) → Orders → OrderDetail.

**Giai đoạn 5. Thư viện số**: Library (danh sách, tải file về bằng `expo-file-system`) → Reader PDF (WebView hoặc `react-native-pdf`). Làm sau cùng vì khó nhất.

**Giai đoạn 6. Hoàn thiện và phát hành**: icon/splash, trạng thái rỗng/lỗi/offline, pull-to-refresh, bàn phím che ô nhập (`KeyboardAvoidingView`), safe area, chạy `npx expo-doctor`.
- [ ] EAS: `eas build:configure`, `eas.json` có 3 profile: `development` (development build, có dev client), `preview` (APK nội bộ để thử trên điện thoại), `production` (AAB/IPA). `app.json` cần `android.package`, `ios.bundleIdentifier`, `version`; API production phải là **HTTPS** (`EXPO_PUBLIC_API_BASE_URL` đặt trong EAS env), không dùng IP LAN hay HTTP.
- [ ] Chạy thử: emulator Android (`10.0.2.2`) và điện thoại thật qua build `preview` trước khi build `production`/submit.

**Giai đoạn 7. Admin (sau)**: chuyển các trang Admin từ web theo cùng quy tắc; bảng và biểu đồ cần thiết kế lại cho màn hình nhỏ.

## Lệnh hay dùng
```powershell
npx expo start
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
Lưu ý: Tamagui, WebView/PDF, file-system đều có native code → Expo Go không đủ, dùng development build ngay từ Giai đoạn 0 (`eas build --profile development` hoặc `npx expo run:android`).

Backend khi dev (từ `../BookStoreBackend`): `./gradlew bootRun`, cần MariaDB và Redis đang chạy. Tài khoản thử lấy từ dữ liệu seed của backend.

## Cách làm việc với Claude (tiết kiệm token)
- Mỗi phiên chỉ giao **một** màn hình hoặc một mục trong checklist, kèm đường dẫn file web tương ứng.
- Đọc đúng file cần chuyển, không quét cả thư mục. Kiểm tra bằng `tsc`, không dùng ảnh chụp.
- Tick `[x]` vào checklist ở trên khi xong để phiên sau biết đã đến đâu.

## Component API (foundation, đã xong)
Màu: `import { colors } from '@/styles/colors'` (paper, forest, charcoal, accent, white, charcoal10/20/50/60/70, forest05/10/40/60, paper60/70, red50/400/600/700, green50/600/700, amber400/500, emerald400/500, overlay). Font tiêu đề: `import { serifFont } from '@/styles/fonts'`. Các component dùng RN + `colors` (không dùng token Tamagui). Icon: `lucide-react-native` (truyền `color={colors.x}`).
Route guard: `<Protected>` (`@/features/auth/components/Protected/Protected`) bọc nội dung màn cần đăng nhập, khách bị chuyển tới `/login?redirect=<path>`; nút cần tài khoản: `const requireAuth = useRequireAuth(); if (!requireAuth()) return;`. Toast: `dispatch(showToast({ message, tone?, action? }))`. Link giữa màn: `router.push('/books/' + slug)`.
Tất cả ở `@/components/common/<Name>/<Name>` (default export):
- `Screen`: `{ children, scroll=true, onRefresh?, refreshing?, edges=['top','left','right'], padded=true, gap?, contentStyle? }`; dùng `scroll={false}` khi con là FlatList (tự lo padding).
- `Button`: `{ children, onPress, variant='primary'|'outline'|'ghost'|'danger', size='md'|'sm', loading?, disabled?, icon?, fullWidth?, style? }`.
- `FormField`: `{ label, error?, hint?, optional?, password?, ...TextInputProps (value, onChangeText, keyboardType, autoComplete, textContentType, returnKeyType, onSubmitEditing...) }`.
- `TextAreaField`: như FormField (không `password`) + `rows=4`.
- `SelectField`: `{ label, value, options: {value,label}[], onValueChange(value), placeholder?, error?, hint?, optional?, disabled? }` (bottom sheet).
- `Checkbox`: `{ checked, onChange(checked), indeterminate?, disabled?, children, style? }`.
- `Modal`: `{ open, title, description?, onClose, children, variant='dialog'|'sheet' }`.
- `QuantityStepper`: `{ value, max, onChange(n), min=1|0, disabled?, size='md'|'sm' }`.
- `StarRating`: `{ rating, reviewCount?, size=14 }`.
- `SearchBar`: `{ variant='header'|'hero', onSubmit?(q) }` (mặc định `router.push('/catalogue?q=...')`).
- `Pagination`: `{ page (1-based), totalPages, onPageChange }`; danh sách dài nên dùng cuộn vô hạn + `LoadMore`.
- `LoadMore`: `{ loading?, hasMore, onLoadMore, endText? }` làm `ListFooterComponent` của FlatList.
- `BookCover`: `{ src: string|null, title, iconSize?, children? (overlay), style? }` (tỉ lệ 2:3, đặt `width` qua style; expo-image).
- `CartButton`: không prop; nút giỏ có badge, `router.push('/cart')`.
- `Toaster`: gắn một lần ở `_layout.tsx` (đã có).
- `ErrorBanner`: `{ message, onRetry? }`. `EmptyState`: `{ icon?: LucideIcon, title, text?, action? }`. `Skeleton`: `{ width?, height?, radius?, style? }`. `Badge`: `{ children, tone='neutral'|'forest'|'accent'|'green'|'red'|'amber', icon? }`. `SectionCard`: `{ title, subtitle?, action?, children }`.
- Không có `CartMergeDialog` trong `_layout.tsx` (còn TODO cho agent giỏ hàng, vị trí đã đánh dấu).
- Ghi chú lint: `npx expo lint` vẫn báo lỗi ở các thư mục web chưa chuyển (bị loại khỏi tsc); chỉ cần sạch ở phần đã chuyển.

## Home/Catalogue notes
- Catalogue filters live in route params (same names as web: q, cat, min, max, fmt, pub, author, inStock, sale, lang, sort); `useCatalogueFilters` reads `useLocalSearchParams` and writes `router.setParams`. `page` is unused: infinite scroll (`useCatalogueBooks`: page 1 via RTK cache, further pages via `initiate` kept in local state).
- Filters render inside `Modal variant="sheet"` (`FilterDrawer`); `BookCard` takes a `style` (flex:1 in the grid, fixed width in Home shelves) and opens the cart's `FormatPicker`.

## BookDetail/Cart/Wishlist notes
- Ported: BookDetail (sticky PurchaseBar, segmented DetailTabs, related shelves), Cart (sheets for FormatPicker-style change and VoucherPicker, remove + Undo toast), Wishlist (FlatList + FormatPicker sheet), CartMergeDialog mounted in _layout. `FormatPicker` is now a bottom-sheet Modal: mount it conditionally, props `{slug, title, onClose}` (`anchorRef` ignored).
- Write-a-review still shows the "coming soon" toast (no backend endpoint). "Read a sample" link omitted (reader port is separate).

## Checkout/Orders notes
- Checkout/Orders screens live in src/pages/{Checkout,CheckoutPay,Orders,OrderDetail}; routes /checkout, /checkout/pay/[code], /orders, /orders/[code] (web `/account/orders` became `/orders`). Orders uses infinite scroll (pages appended in state), not Pagination.
- Checkout shows 409 re-quote and errors as a banner above the summary plus a toast; the new-address form is inline in AddressSection (not AddressFormDialog). `ORDER_STATUS`/`DELIVERY_STATE` in orderLabels gained RN colours (`bg`/`fg`, `color`); the old Tailwind `badge` string stays for Admin.
- Web has no re-order or review actions on orders; none were added.

## Library/Reader notes
- Viewer = `react-native-webview` running pdf.js 3.11.174 (classic build from cdnjs, needs network) with the PDF passed as base64; toolbar (page, zoom) is native. Chosen because Android WebView cannot render PDFs natively and `react-native-pdf` 7 + `react-native-blob-util` declare peer `*` only, so RN 0.88/New Architecture support is unverified; WebView is in the Expo SDK and needs no extra native setup.
- Files: `expo-file-system` (new `File.downloadFileAsync` with `Authorization: Bearer` header + progress) into `Paths.cache/library`; Download then opens the share sheet with `expo-sharing`. Both endpoints are the same as web (`/api/accounts/me/library/:id/content|download`, `/api/catalogue/variants/:id/sample` without token).
- Native packages added (need a development build): `react-native-webview`, `expo-sharing` (config plugin added to app.json), `expo-file-system` (now explicit in package.json). `/sample/[variantId]` takes optional `title` and `slug` query params (replaces web router state).
