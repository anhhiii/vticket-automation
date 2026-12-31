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


Dùng chung: `utils/testData.js` (bộ dữ liệu EP/BVA + thông báo), `utils/mockApi.js` (mock BE ở trình duyệt), `utils/rbacMatrix.js` (ma trận quyền).

### Chạy

```powershell
npm run test:auth         # toàn bộ auth + RBAC (trừ test @heavy)
npm run test:rbac         # chỉ RBAC (UI + API)
npm run test:auth:heavy   # test khoá 5 lần sai (6 lượt đăng nhập)
```
