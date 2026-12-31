import { test, expect } from '../../fixtures/base.fixture.js';
import { getAccountCredentials, ENV } from '../../utils/env.js';
import { mockApi, trackRequests, fakeAuthData } from '../../utils/mockApi.js';
import { uniqueEmail, MESSAGES } from '../../utils/testData.js';

const LOGIN_API = '**/auth/login';

const readSession = (page) =>
  page.evaluate(() => ({
    token: localStorage.getItem('token'),
    user: localStorage.getItem('user'),
  }));

test.describe('Đăng nhập – điều hướng theo vai trò (BE thật)', () => {
  // EP: 3 phân vùng vai trò hợp lệ → 3 đích điều hướng khác nhau
  const ROLE_CASES = [
    { tc: 'TC_AUTH_001', role: 'user', expectedPath: '/', label: 'USER → Trang chủ' },
    { tc: 'TC_AUTH_002', role: 'admin', expectedPath: '/admin/dashboard', label: 'ADMIN → Dashboard quản trị' },
    { tc: 'TC_AUTH_003', role: 'organizer', expectedPath: '/organizer/dashboard', label: 'ORGANIZER → Dashboard Ban tổ chức' },
  ];

  for (const { tc, role, expectedPath, label } of ROLE_CASES) {
    test(`${tc} đăng nhập thành công: ${label}`, async ({ loginPage, page }) => {
      const { email, password } = getAccountCredentials(role);
      await loginPage.goto();
      await loginPage.login(email, password);

      await expect(page).toHaveURL((url) => url.pathname === expectedPath);
      const session = await readSession(page);
      expect(session.token, 'token phải được lưu vào localStorage').toBeTruthy();
      expect(JSON.parse(session.user).role).toBe(role.toUpperCase());

      // Giữ phiên sau khi tải lại trang (F5)
      await page.reload();
      await expect(page).toHaveURL((url) => url.pathname === expectedPath);
      expect((await readSession(page)).token).toBeTruthy();
    });
  }

  test('TC_AUTH_001b Email không phân biệt hoa/thường (EP: email viết HOA vẫn đăng nhập được)', async ({
    loginPage,
    page,
  }) => {
    const { email, password } = getAccountCredentials('user');
    await loginPage.goto();
    await loginPage.login(email.toUpperCase(), password);

    await expect(page).not.toHaveURL(/\/login/);
    expect((await readSession(page)).token).toBeTruthy();
  });
});

test.describe('Đăng nhập – thông tin sai (BE thật)', () => {
  test('TC_AUTH_004a sai mật khẩu → báo lỗi, ở lại trang, không lưu token', async ({ loginPage, page }) => {
    const { email } = getAccountCredentials('user');
    await loginPage.goto();
    await loginPage.login(email, 'WrongPassword@999');

    await loginPage.expectError(MESSAGES.invalidCredentials);
    await expect(page).toHaveURL(/\/login$/);
    expect((await readSession(page)).token).toBeNull();
  });

  test('TC_AUTH_004b Email không tồn tại → cùng thông báo như sai mật khẩu (không lộ email có tồn tại)', async ({
    loginPage,
    page,
  }) => {
    await loginPage.goto();
    await loginPage.login(uniqueEmail('ghost'), 'Password123!');

    await loginPage.expectError(MESSAGES.invalidCredentials);
    await expect(page).toHaveURL(/\/login$/);
    expect((await readSession(page)).token).toBeNull();
  });
});

test.describe('Đăng nhập – trạng thái tài khoản', () => {
  // Mock để chạy được mọi môi trường; thông báo lấy đúng từ auth.service.js của BE.
  test('TC_AUTH_005 tài khoản BANNED bị chặn (mock 403)', async ({ loginPage, page }) => {
    await mockApi(page, LOGIN_API, { status: 403, message: MESSAGES.banned });
    await loginPage.goto();
    await loginPage.login('locked@vticket.test', 'Password123!');

    await loginPage.expectError(MESSAGES.banned);
    await expect(page).toHaveURL(/\/login$/);
    expect((await readSession(page)).token).toBeNull();
  });

  test('TC_AUTH_006 tài khoản chưa xác thực OTP bị chặn (mock 403)', async ({ loginPage, page }) => {
    await mockApi(page, LOGIN_API, { status: 403, message: MESSAGES.notActivated });
    await loginPage.goto();
    await loginPage.login('unverified@vticket.test', 'Test@12345');

    await loginPage.expectError(MESSAGES.notActivated);
    await expect(page).toHaveURL(/\/login$/);
  });

  test('TC_AUTH_005r tài khoản BANNED (BE thật, cần BANNED_EMAIL trong .env)', async ({ loginPage }) => {
    test.skip(!ENV.accounts.banned.email, 'Chưa cấu hình BANNED_EMAIL/BANNED_PASSWORD');
    await loginPage.goto();
    await loginPage.login(ENV.accounts.banned.email, ENV.accounts.banned.password);
    await loginPage.expectError(MESSAGES.banned);
  });

  test('TC_AUTH_006r tài khoản chưa xác thực (BE thật, cần UNVERIFIED_EMAIL trong .env)', async ({ loginPage }) => {
    test.skip(!ENV.accounts.unverified.email, 'Chưa cấu hình UNVERIFIED_EMAIL/UNVERIFIED_PASSWORD');
    await loginPage.goto();
    await loginPage.login(ENV.accounts.unverified.email, ENV.accounts.unverified.password);
    await loginPage.expectError(MESSAGES.notActivated);
  });

  test('TC_AUTH_004c khoá đăng nhập hiển thị thông báo "sai quá 5 lần" (mock 403)', async ({ loginPage, page }) => {
    await mockApi(page, LOGIN_API, { status: 403, message: MESSAGES.lockedOut });
    await loginPage.goto();
    await loginPage.login('any@vticket.test', 'x');
    await loginPage.expectError('quá 5 lần');
  });
});

test.describe('Đăng nhập – validate form phía FE (EP + BVA)', () => {
  test('TC_AUTH_007a bỏ trống Email và Password → trình duyệt chặn, không gọi API', async ({ loginPage, page }) => {
    const calls = trackRequests(page, /\/auth\/login/);
    await loginPage.goto();
    await loginPage.submitButton.click();

    expect(await loginPage.emailInput.evaluate((el) => el.validity.valueMissing)).toBe(true);
    expect(calls.count()).toBe(0);
    await expect(page).toHaveURL(/\/login$/);
  });

  // EP của Email: rỗng | không có "@" | thiếu phần domain | hợp lệ
  const INVALID_EMAILS = [
    { title: 'không có "@"', value: 'abc-khong-hop-le' },
    { title: 'thiếu phần trước "@"', value: '@vticket.com' },
    { title: 'thiếu phần sau "@"', value: 'abc@' },
  ];
  for (const { title, value } of INVALID_EMAILS) {
    test(`TC_AUTH_007b Email sai định dạng (${title}) → bị chặn, không gọi API`, async ({ loginPage, page }) => {
      const calls = trackRequests(page, /\/auth\/login/);
      await loginPage.goto();
      await loginPage.emailInput.fill(value);
      await loginPage.passwordInput.fill('Password123!');
      await loginPage.submitButton.click();

      expect(await loginPage.emailInput.evaluate((el) => el.validity.valid)).toBe(false);
      expect(calls.count()).toBe(0);
    });
  }

  test('TC_AUTH_007c Email hợp lệ, bỏ trống Password → bị chặn tại ô Password', async ({ loginPage, page }) => {
    const calls = trackRequests(page, /\/auth\/login/);
    await loginPage.goto();
    await loginPage.emailInput.fill('abc@vticket.com');
    await loginPage.submitButton.click();

    expect(await loginPage.passwordInput.evaluate((el) => el.validity.valueMissing)).toBe(true);
    expect(calls.count()).toBe(0);
  });

  test('TC_AUTH_007d nút hiện/ẩn mật khẩu đổi type password ↔ text', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.passwordInput.fill('Secret@123');
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');

    await loginPage.togglePasswordButton.click();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'text');
    await loginPage.togglePasswordButton.click();
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
  });

  test('TC_AUTH_007e hiển thị trạng thái "Đang đăng nhập..." và khoá nút khi đang gửi (chống double-submit)', async ({
    loginPage,
    page,
  }) => {
    await mockApi(page, LOGIN_API, { status: 200, data: fakeAuthData('USER'), delayMs: 1500 });
    await loginPage.goto();
    await loginPage.emailInput.fill('a@vticket.com');
    await loginPage.passwordInput.fill('Password123!');
    await loginPage.submitButton.click();

    await expect(loginPage.submitButton).toHaveText('Đang đăng nhập...');
    await expect(loginPage.submitButton).toBeDisabled();
  });

  test('TC_AUTH_007f liên kết "Quên mật khẩu?" và "Đăng ký" điều hướng đúng', async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL(/\/forgot-password$/);

    await loginPage.goto();
    await loginPage.registerLink.click();
    await expect(page).toHaveURL(/\/register$/);
  });
});

test.describe('Đăng nhập – khoá tạm thời sau 5 lần sai (BVA: lần 5 / lần 6)', () => {
  test('TC_AUTH_004d @heavy 5 lần sai đầu → 401; lần thứ 6 → 403 "quá 5 lần" (BE thật, email không tồn tại nên không ảnh hưởng tài khoản seed)', async ({
    loginPage,
    page,
  }) => {
    const email = uniqueEmail('lockout');
    await loginPage.goto();

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const resp = page.waitForResponse((r) => /\/auth\/login$/.test(r.url()) && r.request().method() === 'POST');
      await loginPage.login(email, `Wrong@${attempt}`);
      expect((await resp).status(), `lần ${attempt}`).toBe(401);
    }

    const resp6 = page.waitForResponse((r) => /\/auth\/login$/.test(r.url()) && r.request().method() === 'POST');
    await loginPage.login(email, 'Wrong@6');
    expect((await resp6).status(), 'lần 6').toBe(403);
    await loginPage.expectError('quá 5 lần');
  });
});

test.describe('Đăng nhập – quay lại trang đã yêu cầu & điều hướng an toàn', () => {
  test('TC_AUTH_009 Guest vào Vé của tôi → /login → đăng nhập USER → quay lại Vé của tôi', async ({
    page,
    loginPage,
  }) => {
    const { email, password } = getAccountCredentials('user');
    await page.goto('/my-tickets');
    await expect(page).toHaveURL(/\/login$/);

    await loginPage.login(email, password);
    await expect(page).toHaveURL(/\/my-tickets$/);
  });

  test('TC_AUTH_009b Guest vào trang Admin → đăng nhập USER → KHÔNG được đưa vào /admin (về Trang chủ)', async ({
    page,
    loginPage,
  }) => {
    // Mock đăng nhập USER: chỉ kiểm tra logic điều hướng an toàn của FE (getPostLoginRedirect), tiết kiệm rate-limit BE
    await mockApi(page, LOGIN_API, { status: 200, data: fakeAuthData('USER') });
    const email = 'user@vticket.test';
    const password = 'Password123!';
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/login$/);

    await loginPage.login(email, password);
    await expect(page).toHaveURL((url) => url.pathname === '/');
  });

  test('TC_AUTH_009c Guest vào trang Ban tổ chức → đăng nhập USER → về Trang chủ (không vào /organizer)', async ({
    page,
    loginPage,
  }) => {
    await mockApi(page, LOGIN_API, { status: 200, data: fakeAuthData('USER') });
    const email = 'user@vticket.test';
    const password = 'Password123!';
    await page.goto('/organizer/events');
    await expect(page).toHaveURL(/\/login$/);

    await loginPage.login(email, password);
    await expect(page).toHaveURL((url) => url.pathname === '/');
  });

  // authRedirect.getPostLoginRedirect: mọi "from" bắt đầu bằng /admin đều bị coi là không an toàn
  // → ADMIN luôn được đưa về Dashboard quản trị thay vì trang đã yêu cầu.
  test('TC_AUTH_009d Guest vào trang Admin → đăng nhập ADMIN → về Dashboard quản trị (không quay lại trang /admin đã yêu cầu)', async ({
    page,
    loginPage,
  }) => {
    const { email, password } = getAccountCredentials('admin');
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/login/);
    await loginPage.login(email, password);
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
  });
});

test.describe('Đăng nhập Google', () => {
  test.fixme(
    'TC_AUTH_008 đăng nhập bằng Google',
    'Cần popup OAuth thật của Google + tài khoản thử nghiệm; chưa tự động hoá được ổn định. Kiểm thử thủ công hoặc mock google-login ở tầng API.'
  );
});
