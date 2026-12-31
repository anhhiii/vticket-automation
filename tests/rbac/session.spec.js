import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../../fixtures/base.fixture.js';
import { getAccountCredentials } from '../../utils/env.js';
import { forgedExpiredJwt, forgedValidExpJwt } from '../../utils/testData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pathnameIs = (expected) => (url) => url.pathname === expected;

const readSession = (page) =>
  page.evaluate(() => ({ token: localStorage.getItem('token'), user: localStorage.getItem('user') }));

/** Gieo phiên giả MỘT LẦN cho tab (sessionStorage chặn gieo lại sau khi FE xoá phiên và chuyển trang). */
const setSession = (page, { token, user }) =>
  page.addInitScript(
    ({ t, u }) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      if (t !== null) localStorage.setItem('token', t);
      if (u !== null) localStorage.setItem('user', u);
    },
    { t: token, u: user === null ? null : typeof user === 'string' ? user : JSON.stringify(user) }
  );

const userRecord = (role) => ({ id: '000000000000000000000000', email: 'forged@x.test', role, status: 'ACTIVE' });

test.describe('Session – token không hợp lệ phía FE', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('TC_AUTH_026a token rác "abc.def.ghi" → BE 401 → FE xoá phiên và chuyển về Đăng nhập', async ({ page }) => {
    await setSession(page, { token: 'abc.def.ghi', user: userRecord('USER') });
    await page.goto('/my-tickets');

    await expect(page).toHaveURL(pathnameIs('/login'));
    // FE có thể điều hướng tới /login 2 lần liên tiếp (router + window.location khi refresh thất bại)
    // → đọc localStorage bằng expect.poll để tự thử lại nếu context bị huỷ giữa chừng.
    await expect
      .poll(() => readSession(page).catch(() => 'navigating'), { timeout: 5000 })
      .toEqual({ token: null, user: null });
  });

  test('TC_AUTH_026b token đã hết hạn (exp = 2001) → bị từ chối, về Đăng nhập', async ({ page }) => {
    await setSession(page, { token: forgedExpiredJwt('USER'), user: userRecord('USER') });
    await page.goto('/my-tickets');
    await expect(page).toHaveURL(pathnameIs('/login'));
  });

  test('TC_AUTH_026c token sai chữ ký nhưng còn hạn → bị từ chối, về Đăng nhập', async ({ page }) => {
    await setSession(page, { token: forgedValidExpJwt('USER'), user: userRecord('USER') });
    await page.goto('/my-tickets');
    await expect(page).toHaveURL(pathnameIs('/login'));
  });

  test('TC_AUTH_026d có token nhưng "user" trong localStorage bị hỏng JSON → không có role → /403 (không crash)', async ({
    page,
  }) => {
    const token = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../.auth/user.json'), 'utf-8'))
      .origins.flatMap((o) => o.localStorage)
      .find((i) => i.name === 'token').value;
    await setSession(page, { token, user: '{not-json' });
    await page.goto('/my-tickets');

    await expect(page).toHaveURL(pathnameIs('/403'));
  });

  test('TC_AUTH_026e chỉ có "user" mà thiếu token → coi như chưa đăng nhập → /login', async ({ page }) => {
    await setSession(page, { token: null, user: userRecord('USER') });
    await page.goto('/my-tickets');
    await expect(page).toHaveURL(pathnameIs('/login'));
  });
});

test.describe('Session – leo thang đặc quyền phía client (sửa role trong localStorage)', () => {
  test.use({ storageState: path.resolve(__dirname, '../../.auth/user.json') });

  test('TC_AUTH_026f USER sửa localStorage role=ADMIN: FE có thể mở giao diện Admin nhưng MỌI API Admin phải bị BE từ chối (401/403)', async ({
    page,
  }) => {
    // Lấy token USER hợp lệ từ storageState rồi chỉ sửa role ở phía client
    await page.goto('/');
    await page.evaluate(() => {
      const u = JSON.parse(localStorage.getItem('user'));
      localStorage.setItem('user', JSON.stringify({ ...u, role: 'ADMIN' }));
    });

    const adminResponses = [];
    page.on('response', (r) => {
      if (/\/api\/v1\/admin\//.test(r.url()) && r.request().method() !== 'OPTIONS') adminResponses.push(r.status());
    });

    await page.goto('/admin/dashboard');
    await page.waitForLoadState('networkidle');

    expect(adminResponses.length, 'Trang Admin phải gọi ít nhất một API Admin').toBeGreaterThan(0);
    for (const status of adminResponses) {
      expect([401, 403], `API Admin trả ${status} cho token của USER`).toContain(status);
    }
  });
});

test.describe('Session – refresh token (BE thật)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('TC_AUTH_026g access token hết hạn nhưng còn refresh cookie → FE tự làm mới, người dùng KHÔNG bị đăng xuất', async ({
    page,
    loginPage,
  }) => {
    const { email, password } = getAccountCredentials('user');
    await loginPage.goto();
    await loginPage.login(email, password);
    await expect(page).not.toHaveURL(pathnameIs('/login'));

    const goodToken = await page.evaluate(() => localStorage.getItem('token'));
    await page.evaluate(() => localStorage.setItem('token', 'expired.access.token'));

    await page.goto('/my-tickets');
    await expect(page).toHaveURL(pathnameIs('/my-tickets'));
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('token')))
      .not.toBe('expired.access.token');
    expect(goodToken).toBeTruthy();
  });
});

test.describe('Đăng xuất', () => {
  // Dùng phiên USER do bước setup tạo (project rbac phụ thuộc setup → token luôn còn hạn)
  test.use({ storageState: path.resolve(__dirname, '../../.auth/user.json') });

  test('TC_AUTH_010 đăng xuất xoá token/user, Header về trạng thái Guest và chặn trang riêng tư', async ({
    homePage,
    header,
    page,
  }) => {
    await homePage.goto();
    await expect(header.accountMenuButton).toBeVisible();

    await header.logout();

    await expect(header.loginLink).toBeVisible();
    await expect(header.registerLink).toBeVisible();
    const session = await readSession(page);
    expect(session.token).toBeNull();
    expect(session.user).toBeNull();

    await page.goto('/my-tickets');
    await expect(page).toHaveURL(/\/login$/);
  });
});

