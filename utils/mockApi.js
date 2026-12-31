import { ENV } from './env.js';

/**
 * Mock một endpoint BE ở tầng trình duyệt (page.route) để test logic FE độc lập với BE,
 * đồng thời tránh rate-limit (authLimiter 30/15', otpLimiter 5/15', registerLimiter 20/15').
 * Tự trả CORS + xử lý preflight OPTIONS vì FE (5173) gọi BE (5000) khác origin.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string | RegExp} pattern  ví dụ '**\/auth/login'
 * @param {{ status?: number, message?: string, data?: any, delayMs?: number, calls?: any[] }} [opts]
 *        `calls` (mảng) sẽ được push body JSON của mỗi request để assert payload.
 */
export async function mockApi(page, pattern, opts = {}) {
  const { status = 200, message = 'OK', data = null, delayMs = 0, calls } = opts;

  await page.route(pattern, async (route) => {
    const req = route.request();
    const origin = req.headers()['origin'] || ENV.baseUrl;
    const cors = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type, authorization',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    };

    if (req.method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: cors });
    }

    if (calls) {
      let body = null;
      try {
        body = req.postDataJSON();
      } catch {
        body = req.postData();
      }
      calls.push(body);
    }

    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));

    await route.fulfill({
      status,
      contentType: 'application/json',
      headers: cors,
      body: JSON.stringify({ success: status < 400, statusCode: status, message, data }),
    });
  });
}

/**
 * Đếm số request thật đã được gửi tới endpoint khớp `matcher` (chỉ tính POST/GET... trừ OPTIONS).
 * @param {import('@playwright/test').Page} page
 * @param {RegExp} matcher
 * @returns {{ count: () => number }}
 */
export function trackRequests(page, matcher) {
  let n = 0;
  page.on('request', (req) => {
    if (req.method() !== 'OPTIONS' && matcher.test(req.url())) n += 1;
  });
  return { count: () => n };
}

/** Body trả về của BE khi đăng nhập thành công (dùng cho mock). */
export function fakeAuthData(role = 'USER', email = 'mock@vticket.test') {
  return {
    token: 'mock.jwt.token',
    user: { id: '64b000000000000000000001', email, fullName: 'Mock User', role, status: 'ACTIVE' },
  };
}
