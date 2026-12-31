# VTicket E2E Test Framework (Playwright + Page Object Model)

Framework kiểm thử tự động End-to-End cho hệ thống **VTicket** sử dụng **Playwright (JavaScript)** và kiến trúc **Page Object Model (POM)** trên trình duyệt **Chromium**.

## 1. Cấu trúc thư mục

```text
vticket-e2e/
├── .auth/                    # storageState tự sinh bởi auth.setup.js (gitignored)
├── fixtures/
│   └── base.fixture.js       # Inject sẵn các Page Objects vào test
├── pages/
│   ├── base/BasePage.js      # Class cha dùng chung (goto, alertBanner, dialog, expectUrl)
│   ├── components/           # Component dùng chung (HeaderComponent)
│   ├── auth/                 # LoginPage, RegisterPage
│   ├── event/                # HomePage, EventListPage, EventDetailPage, BookingPage
│   ├── ticket/               # OrderPage, OrderSuccessPage, MyTicketsPage
│   ├── organizer/            # OrganizerEventsPage
│   └── admin/                # AdminDashboardPage
├── utils/
│   ├── env.js                # Đọc cấu hình từ .env
│   └── apiHelper.js          # Gọi BE API (/api/v1) để login / seed data
├── tests/
│   ├── auth.setup.js         # Tạo session (.auth/*.json) cho user, organizer, admin
│   └── smoke/                # Smoke tests kiểm tra nhanh các luồng chính theo role
├── playwright.config.js      # Cấu hình projects: setup, guest, user, organizer, admin
├── jsconfig.json
└── .env.example
```

## 2. Cài đặt

```powershell
npm install
npx playwright install chromium
```

Tạo file `.env` từ `.env.example` (đã tạo sẵn với cấu hình mặc định khớp `BE/prisma/seed.js` và `FE/.env`):
- `BASE_URL=http://localhost:5173`
- `API_URL=http://localhost:5000/api/v1`

## 3. Cách chạy test

> Đảm bảo **VTicket BE** (`localhost:5000`) và **VTicket FE** (`localhost:5173`) đang chạy, và database đã được seed (`npm run db:seed` trong `BE`).

- Chạy toàn bộ test (tự động chạy `setup` trước các role cần auth):
  ```powershell
  npm test
  ```
- Chạy riêng smoke tests:
  ```powershell
  npm run test:smoke
  ```
- Chạy giao diện tương tác (UI Mode):
  ```powershell
  npm run test:ui
  ```
- Chạy có hiển thị trình duyệt (headed):
  ```powershell
  npm run test:headed
  ```
- Chạy riêng theo role (ví dụ `guest` hoặc `user`):
  ```powershell
  npx playwright test --project=guest
  npx playwright test --project=user
  ```
- Xem báo cáo HTML sau khi chạy:
  ```powershell
  npm run report
  ```

## 4. Hướng dẫn mở rộng (Thêm Page Object & Test mới)

1. **Tạo/cập nhật Page Object trong `pages/<domain>/`**:
   - Kế thừa `BasePage`.
   - Khai báo locator bằng getter (`get ...()`) ưu tiên `getByRole`, `getByLabel`, `getByPlaceholder`, `#id`.
   - Đóng gói hành động nghiệp vụ thành method (`async login(email, password)`).
2. **Đăng ký vào `fixtures/base.fixture.js`**:
   - Khai báo fixture mới để test nhận trực tiếp qua destructuring `async ({ myPage }) => { ... }`.
3. **Viết test trong `tests/<domain>/*.spec.js`**:
   - Import `{ test, expect }` từ `../../fixtures/base.fixture.js`.
   - Khớp tên file/thư mục với `testMatch` trong `playwright.config.js` (`guest`, `user`, `organizer`, `admin`).



## 9. Kiểm thử Authentication & RBAC

Bộ test sinh từ checklist `docs/VTICKET_Test_Checklist_v5.xlsx` (nhóm TC_AUTH_xxx), đối chiếu lại với code FE/BE thật.
Mã TC trong tên test (`TC_AUTH_0xx`, `TC_AUTH_API_xxx`) để truy vết về checklist.

| File | Nội dung | Project |
|---|---|---|
| `tests/auth/login.spec.js` | Đăng nhập theo vai trò, sai thông tin, BANNED/chưa OTP, validate form, khoá sau 5 lần sai, quay lại trang cũ, chống open-redirect | guest |
| `tests/auth/register.spec.js` | Đăng ký: điều khoản, BVA họ tên/mật khẩu, trùng email, mismatch | guest |
| `tests/auth/verify-otp.spec.js` | Xác thực OTP: BVA độ dài 0/5/6/7, ký tự chữ, paste, hết hạn, gửi lại | guest |
| `tests/auth/forgot-password.spec.js` | Quên mật khẩu 3 bước: email EP, OTP BVA, chính sách mật khẩu BVA, đếm ngược 60s | guest |
| `tests/rbac/route-guard.spec.js` | Ma trận Guest/USER/ORGANIZER/ADMIN × 15 trang bảo vệ + trang công khai + menu Header | rbac |
| `tests/rbac/session.spec.js` | Token rác/hết hạn/giả chữ ký, role bị sửa ở client, refresh token tự động, đăng xuất | rbac |
| `tests/api/auth-api.spec.js` | API auth: EP/BVA, chống dò email, injection, refresh-token rotation, logout | api |
| `tests/api/rbac-api.spec.js` | Ma trận quyền ở BE (401/403), các dạng token sai, thao tác ghi bị chặn | api |

Dùng chung: `utils/testData.js` (bộ dữ liệu EP/BVA + thông báo), `utils/mockApi.js` (mock BE ở trình duyệt), `utils/rbacMatrix.js` (ma trận quyền).

### Chạy

```powershell
npm run test:auth         # toàn bộ auth + RBAC (trừ test @heavy)
npm run test:rbac         # chỉ RBAC (UI + API)
npm run test:auth:heavy   # test khoá 5 lần sai (6 lượt đăng nhập)
```

### Lưu ý quan trọng: rate limit của BE

BE giới hạn theo IP (lưu Redis, cửa sổ 15 phút): đăng nhập/xác thực OTP/đặt lại mật khẩu **30 lượt**, gửi OTP/quên mật khẩu **5 lượt**, đăng ký **20 lượt**.
Một lần chạy `test:auth` dùng khoảng 28/30 lượt đăng nhập, nên **chạy lại ngay sẽ bị 429**. Cách xử lý:
- đợi 15 phút giữa hai lần chạy, hoặc
- xoá khoá `rl:*` trong Redis trước khi chạy, hoặc
- (khuyến nghị) trong môi trường test cho phép ghi đè giới hạn bằng biến môi trường ở BE.

Để tiết kiệm lượt, test chỉ kiểm tra logic FE (điều hướng, thông báo, validate) dùng **mock BE** (`mockApi`); chỉ các test cần tích hợp thật mới gọi BE.

### Biến môi trường tuỳ chọn (.env)

```
BANNED_EMAIL=...           UNVERIFIED_EMAIL=...        # bật test BANNED / chưa xác thực bằng BE thật
E2E_ALLOW_DATA_CREATION=true                           # bật test đăng ký biên hợp lệ (tạo tài khoản thật, cần SMTP)
```

### Không tự động hoá được
- Đăng nhập Google (`test.fixme`): cần popup OAuth thật.
- Nhận OTP thật qua email (đăng ký/quên mật khẩu thành công đầu-cuối): OTP chỉ gửi qua email, nên luồng thành công dùng mock BE.
