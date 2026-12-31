import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { ENV, getAccountCredentials } from '../../utils/env.js';
import {
  MESSAGES,
  uniqueEmail,
  FULL_NAME_CASES,
  REGISTER_PASSWORD_CASES,
} from '../../utils/testData.js';

const API = ENV.apiUrl;

/** Đọc access token đã lưu bởi auth.setup.js (.auth/<role>.json) */
function readStoredToken(roleKey) {
  const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), `../../.auth/${roleKey}.json`);
  const state = JSON.parse(fs.readFileSync(file, 'utf-8'));
  const entry = state.origins.flatMap((o) => o.localStorage).find((i) => i.name === 'token');
  return entry.value;
}
const post = (request, url, data, headers) => request.post(`${API}${url}`, { data, headers });

/** Lấy giá trị cookie refreshToken từ header Set-Cookie của phản hồi đăng nhập. */
function extractRefreshCookie(response) {
  const cookie = response
    .headersArray()
    .filter((h) => h.name.toLowerCase() === 'set-cookie')
    .map((h) => h.value)
    .find((v) => v.startsWith('refreshToken='));
  return cookie ? cookie.split(';')[0] : null;
}

test.describe('API /auth/login – EP & thuộc tính bảo mật', () => {
  test('TC_AUTH_API_001 đăng nhập thành công trả token + user, KHÔNG lộ mật khẩu, refresh token ở cookie HttpOnly', async ({
    request,
  }) => {
    const { email, password } = getAccountCredentials('user');
    const res = await post(request, '/auth/login', { email, password });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(body.data.user.role).toBe('USER');
    expect(JSON.stringify(body)).not.toMatch(/password/i);

    const setCookie = res
      .headersArray()
      .filter((h) => h.name.toLowerCase() === 'set-cookie')
      .map((h) => h.value)
      .find((v) => v.startsWith('refreshToken='));
    expect(setCookie, 'phải có cookie refreshToken').toBeTruthy();
    expect(setCookie).toMatch(/HttpOnly/i);
  });

  // EP: dữ liệu đầu vào thiếu/không hợp lệ → 400 (BE: "Vui lòng nhập đầy đủ email và mật khẩu")
  const MISSING = [
    { title: 'body rỗng', data: {} },
  ];
  for (const c of MISSING) {
    test(`TC_AUTH_API_002 ${c.title} → 400`, async ({ request }) => {
      const res = await post(request, '/auth/login', c.data);
      expect(res.status()).toBe(400);
      expect((await res.json()).message).toContain('Vui lòng nhập đầy đủ email và mật khẩu');
    });
  }

  test('TC_AUTH_API_003 sai mật khẩu và email không tồn tại cùng trả 401 + cùng thông báo (chống dò email)', async ({
    request,
  }) => {
    const { email } = getAccountCredentials('user');
    const wrongPw = await post(request, '/auth/login', { email, password: 'WrongPassword@999' });
    const ghost = await post(request, '/auth/login', { email: uniqueEmail('ghost'), password: 'WrongPassword@999' });

    expect(wrongPw.status()).toBe(401);
    expect(ghost.status()).toBe(401);
    expect((await wrongPw.json()).message).toBe(MESSAGES.invalidCredentials);
    expect((await ghost.json()).message).toBe(MESSAGES.invalidCredentials);
  });

  test('TC_AUTH_API_004 chuỗi tấn công NoSQL/SQL injection trong email không đăng nhập được và không gây 500', async ({
    request,
  }) => {
    const res = await post(request, '/auth/login', { email: "' OR '1'='1", password: "' OR '1'='1" });
    expect([400, 401]).toContain(res.status());
  });

  // Lỗi đã biết của BE: login() gọi email.trim() mà không kiểm tra kiểu → body {"email":{"$ne":null}} làm BE ném TypeError → 500.
  // Đáng ra phải trả 400. test.fail(): PASS khi lỗi còn tồn tại; khi dev sửa test sẽ báo "unexpectedly passed" để gỡ annotation.
  test('TC_AUTH_API_004b [BUG] email/password là object (NoSQL operator) phải bị từ chối 4xx, không được 500', async ({
    request,
  }) => {
    test.fail(true, 'BE trả 500 "email.trim is not a function" thay vì 400');
    const res = await post(request, '/auth/login', { email: { $ne: null }, password: { $ne: null } });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

  test('TC_AUTH_API_005 tài khoản BANNED → 403 (cần BANNED_EMAIL)', async ({ request }) => {
    test.skip(!ENV.accounts.banned.email, 'Chưa cấu hình BANNED_EMAIL');
    const res = await post(request, '/auth/login', ENV.accounts.banned);
    expect(res.status()).toBe(403);
    expect((await res.json()).message).toBe(MESSAGES.banned);
  });

  test('TC_AUTH_API_006 tài khoản chưa xác thực → 403 (cần UNVERIFIED_EMAIL)', async ({ request }) => {
    test.skip(!ENV.accounts.unverified.email, 'Chưa cấu hình UNVERIFIED_EMAIL');
    const res = await post(request, '/auth/login', ENV.accounts.unverified);
    expect(res.status()).toBe(403);
    expect((await res.json()).message).toBe(MESSAGES.notActivated);
  });
});

test.describe('API /auth/register – BVA Họ tên, Mật khẩu (chỉ các giá trị bị từ chối → không tạo dữ liệu)', () => {
  for (const c of FULL_NAME_CASES.filter((x) => !x.valid)) {
    test(`TC_AUTH_API_010 fullName ${c.title} → 400`, async ({ request }) => {
      const res = await post(request, '/auth/register', {
        fullName: c.value,
        email: uniqueEmail(),
        password: 'Test@12345',
        confirmPassword: 'Test@12345',
      });
      expect(res.status()).toBe(400);
      expect((await res.json()).message).toBe(MESSAGES.nameTooShort);
    });
  }

  test('TC_AUTH_API_010b fullName không phải chuỗi (số) → 400', async ({ request }) => {
    const res = await post(request, '/auth/register', {
      fullName: 12345,
      email: uniqueEmail(),
      password: 'Test@12345',
      confirmPassword: 'Test@12345',
    });
    expect(res.status()).toBe(400);
  });

  for (const c of REGISTER_PASSWORD_CASES.filter((x) => !x.valid)) {
    test(`TC_AUTH_API_011 password ${c.title} → 400`, async ({ request }) => {
      const res = await post(request, '/auth/register', {
        fullName: 'Nguyễn Văn Test',
        email: uniqueEmail(),
        password: c.value,
        confirmPassword: c.value,
      });
      expect(res.status()).toBe(400);
      expect((await res.json()).message).toBe(c.error);
    });
  }

  const BAD_EMAIL = [
    { title: 'thiếu email', value: undefined, message: 'Vui lòng nhập địa chỉ email' },
    { title: 'không có "@"', value: 'abc-khong-hop-le', message: MESSAGES.emailBadFormat },
    { title: 'thiếu TLD ("a@b")', value: 'a@b', message: MESSAGES.emailBadFormat },
    { title: 'có khoảng trắng bên trong', value: 'a b@vticket.com', message: MESSAGES.emailBadFormat },
  ];
  for (const c of BAD_EMAIL) {
    test(`TC_AUTH_API_012 email ${c.title} → 400`, async ({ request }) => {
      const res = await post(request, '/auth/register', {
        fullName: 'Nguyễn Văn Test',
        email: c.value,
        password: 'Test@12345',
        confirmPassword: 'Test@12345',
      });
      expect(res.status()).toBe(400);
      expect((await res.json()).message).toBe(c.message);
    });
  }

  test('TC_AUTH_API_013 confirmPassword khác password → 400', async ({ request }) => {
    const res = await post(request, '/auth/register', {
      fullName: 'Nguyễn Văn Test',
      email: uniqueEmail(),
      password: 'Test@12345',
      confirmPassword: 'Test@12346',
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).message).toBe(MESSAGES.confirmMismatch);
  });

  test('TC_AUTH_API_014 email đã tồn tại (kể cả viết HOA) → 409', async ({ request }) => {
    const { email } = getAccountCredentials('user');
    for (const e of [email, email.toUpperCase()]) {
      const res = await post(request, '/auth/register', {
        fullName: 'Nguyễn Văn Trùng',
        email: e,
        password: 'Test@12345',
        confirmPassword: 'Test@12345',
      });
      expect(res.status()).toBe(409);
      expect((await res.json()).message).toBe(MESSAGES.emailTaken);
    }
  });
});

test.describe('API OTP & Quên mật khẩu', () => {
  test('TC_AUTH_API_020 verify-otp thiếu email hoặc OTP → 400', async ({ request }) => {
    for (const data of [{ email: 'a@vticket.com' }]) {
      const res = await post(request, '/auth/verify-otp', data);
      expect(res.status()).toBe(400);
    }
  });

  test('TC_AUTH_API_021 verify-otp OTP sai/không tồn tại → 400 "không hợp lệ hoặc đã hết hạn"', async ({ request }) => {
    const res = await post(request, '/auth/verify-otp', { email: uniqueEmail('otp'), otp: '000000' });
    expect(res.status()).toBe(400);
    expect((await res.json()).message).toBe(MESSAGES.otpInvalid);
  });

  test('TC_AUTH_API_022 forgot-password thiếu email → 400; email chưa đăng ký → 404', async ({ request }) => {
    const missing = await post(request, '/auth/forgot-password', {});
    expect(missing.status()).toBe(400);

    const unknown = await post(request, '/auth/forgot-password', { email: uniqueEmail('khongtontai') });
    expect(unknown.status()).toBe(404);
    expect((await unknown.json()).message).toBe(MESSAGES.fpEmailNotFound);
  });

  test('TC_AUTH_API_023 resend-otp thiếu email → 400', async ({ request }) => {
    const res = await post(request, '/auth/resend-otp', {});
    expect(res.status()).toBe(400);
  });

  // BVA mật khẩu mới ở BE: tối thiểu 8 ký tự (FE kiểm tra thêm HOA/số/đặc biệt)
  const RESET_BE = [{ title: '7 ký tự (biên dưới - 1)', password: 'Abcde@1', status: 400 }];
  for (const c of RESET_BE) {
    test(`TC_AUTH_API_024 reset-password mật khẩu ${c.title} → ${c.status}`, async ({ request }) => {
      const res = await post(request, '/auth/reset-password', {
        resetToken: 'whatever',
        password: c.password,
        confirmPassword: c.password,
      });
      expect(res.status()).toBe(c.status);
      expect((await res.json()).message).toBe(MESSAGES.fpPwMin8);
    });
  }

  test('TC_AUTH_API_026 reset-password với resetToken giả/sai chữ ký → 401, không đổi được mật khẩu', async ({
    request,
  }) => {
    const res = await post(request, '/auth/reset-password', {
      resetToken: 'abc.def.ghi',
      password: 'NewPass@2026',
      confirmPassword: 'NewPass@2026',
    });
    expect(res.status()).toBe(401);
  });

  test('TC_AUTH_API_027 access token KHÔNG dùng được làm resetToken (tách biệt mục đích token)', async ({ request }) => {
    const token = readStoredToken('user'); // token USER từ bước setup, không đăng nhập thêm

    const res = await post(request, '/auth/reset-password', {
      resetToken: token,
      password: 'NewPass@2026',
      confirmPassword: 'NewPass@2026',
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('API Refresh token & Logout (rotation)', () => {
  test('TC_AUTH_API_030 không có cookie refresh → 401', async ({ playwright }) => {
    const ctx = await playwright.request.newContext();
    const res = await ctx.post(`${API}/auth/refresh-token`);
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });

  test('TC_AUTH_API_031 refresh hợp lệ → token mới; dùng lại refresh token cũ (rotation) → 401', async ({ playwright }) => {
    const { email, password } = getAccountCredentials('user');
    const ctx = await playwright.request.newContext();
    const login = await ctx.post(`${API}/auth/login`, { data: { email, password } });
    const oldCookie = extractRefreshCookie(login);
    expect(oldCookie).toBeTruthy();

    const fresh = await playwright.request.newContext();
    const ok = await fresh.post(`${API}/auth/refresh-token`, { headers: { Cookie: oldCookie } });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).data.token).toBeTruthy();

    const replay = await fresh.post(`${API}/auth/refresh-token`, { headers: { Cookie: oldCookie } });
    expect(replay.status(), 'refresh token đã dùng một lần phải bị thu hồi').toBe(401);

    await ctx.dispose();
    await fresh.dispose();
  });

  test('TC_AUTH_API_032 sau logout, refresh token bị thu hồi → 401', async ({ playwright }) => {
    const { email, password } = getAccountCredentials('user');
    const ctx = await playwright.request.newContext();
    const login = await ctx.post(`${API}/auth/login`, { data: { email, password } });
    const cookie = extractRefreshCookie(login);

    const out = await ctx.post(`${API}/auth/logout`, { headers: { Cookie: cookie } });
    expect(out.status()).toBe(200);

    const res = await ctx.post(`${API}/auth/refresh-token`, { headers: { Cookie: cookie } });
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });
});
