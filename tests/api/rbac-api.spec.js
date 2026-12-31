import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { ENV } from '../../utils/env.js';
import { PROTECTED_ENDPOINTS, ROLES } from '../../utils/rbacMatrix.js';
import { MESSAGES, forgedExpiredJwt, forgedValidExpJwt } from '../../utils/testData.js';

const API = ENV.apiUrl;
const tokens = {};

// Dùng lại access token do auth.setup.js đã lưu (.auth/<role>.json) → không tốn thêm lượt đăng nhập
const __dirname = path.dirname(fileURLToPath(import.meta.url));
test.beforeAll(() => {
  for (const role of ROLES) {
    const state = JSON.parse(fs.readFileSync(path.resolve(__dirname, `../../.auth/${role.toLowerCase()}.json`), 'utf-8'));
    tokens[role] = state.origins.flatMap((o) => o.localStorage).find((i) => i.name === 'token').value;
  }
});

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

test.describe('RBAC API – ma trận quyền (guest → 401, sai vai trò → 403, đúng vai trò → qua cổng phân quyền)', () => {
  for (const ep of PROTECTED_ENDPOINTS) {
    test(`TC_AUTH_API_100 GET ${ep.path} – Guest bị 401`, async ({ request }) => {
      const res = await request.get(`${API}${ep.path}`);
      expect(res.status()).toBe(401);
      expect((await res.json()).message).toBe(MESSAGES.loginRequired);
    });

    for (const role of ROLES) {
      const allowed = ep.allowed.includes(role);
      test(`TC_AUTH_API_101 GET ${ep.path} – ${role} ${allowed ? 'được phép' : 'bị 403'}`, async ({ request }) => {
        const res = await request.get(`${API}${ep.path}`, { headers: bearer(tokens[role]) });
        if (allowed) {
          // Đã qua authenticate + authorize: kết quả nghiệp vụ có thể 200/404 nhưng KHÔNG được là 401/403
          // Chỉ xác nhận đã QUA cổng authenticate/authorize; lỗi nghiệp vụ (404/500...) không thuộc phạm vi RBAC
          expect([401, 403], `${role} phải qua được cổng phân quyền`).not.toContain(res.status());
        } else {
          expect(res.status()).toBe(403);
          expect((await res.json()).message).toBe(MESSAGES.forbidden);
        }
      });
    }
  }
});

test.describe('RBAC API – các dạng token không hợp lệ (EP) trên endpoint cần ADMIN', () => {
  const ENDPOINT = '/admin/dashboard';

  const BAD_AUTH = [
    { title: 'không có header Authorization', headers: {}, message: MESSAGES.loginRequired },
    { title: 'sai scheme (Basic)', headers: { Authorization: 'Basic YWRtaW46YWRtaW4=' }, message: MESSAGES.loginRequired },
    { title: '"Bearer" không kèm token', headers: { Authorization: 'Bearer' }, message: MESSAGES.loginRequired },
    { title: 'Bearer + khoảng trắng (HTTP cắt khoảng trắng cuối nên giống "Bearer")', headers: { Authorization: 'Bearer ' }, message: MESSAGES.loginRequired },
    { title: 'token rác "abc.def.ghi"', headers: { Authorization: 'Bearer abc.def.ghi' }, message: MESSAGES.tokenInvalid },
    { title: 'token "null"', headers: { Authorization: 'Bearer null' }, message: MESSAGES.tokenInvalid },
    {
      title: 'JWT giả role=ADMIN, sai chữ ký, còn hạn (thử leo thang)',
      headers: { Authorization: `Bearer ${forgedValidExpJwt('ADMIN')}` },
      message: MESSAGES.tokenInvalid,
    },
    {
      title: 'JWT giả role=ADMIN đã hết hạn',
      headers: { Authorization: `Bearer ${forgedExpiredJwt('ADMIN')}` },
      message: MESSAGES.tokenInvalid,
    },
  ];

  for (const c of BAD_AUTH) {
    test(`TC_AUTH_API_110 ${c.title} → 401`, async ({ request }) => {
      const res = await request.get(`${API}${ENDPOINT}`, { headers: c.headers });
      expect(res.status()).toBe(401);
      expect((await res.json()).message).toBe(c.message);
    });
  }

  test('TC_AUTH_API_111 token đặt trong query string (?token=) không được chấp nhận', async ({ request }) => {
    const res = await request.get(`${API}${ENDPOINT}?token=${tokens.ADMIN}`);
    expect(res.status()).toBe(401);
  });

  test('TC_AUTH_API_112 token ADMIN hợp lệ vẫn dùng được (đối chứng)', async ({ request }) => {
    const res = await request.get(`${API}${ENDPOINT}`, { headers: bearer(tokens.ADMIN) });
    expect([401, 403]).not.toContain(res.status());
  });
});

test.describe('RBAC API – thao tác ghi bị chặn đúng vai trò', () => {
  test('TC_AUTH_API_120 USER không tạo được sự kiện của Ban tổ chức (POST /organizer/events → 403)', async ({ request }) => {
    const res = await request.post(`${API}/organizer/events`, { headers: bearer(tokens.USER), data: {} });
    expect(res.status()).toBe(403);
  });

  test('TC_AUTH_API_121 ADMIN không gọi được API của Ban tổ chức (403)', async ({ request }) => {
    const res = await request.post(`${API}/organizer/events`, { headers: bearer(tokens.ADMIN), data: {} });
    expect(res.status()).toBe(403);
  });

  test('TC_AUTH_API_122 ORGANIZER không duyệt được sự kiện / không quản trị người dùng (403)', async ({ request }) => {
    const res = await request.get(`${API}/admin/users`, { headers: bearer(tokens.ORGANIZER) });
    expect(res.status()).toBe(403);
  });

  test('TC_AUTH_API_123 Guest không tạo được sự kiện (401) – kiểm tra authenticate chạy trước validate', async ({
    request,
  }) => {
    const res = await request.post(`${API}/organizer/events`, { data: {} });
    expect(res.status()).toBe(401);
  });
});

test.describe('Hồi quy lỗi nghiệp vụ phát hiện khi chạy ma trận RBAC', () => {
  // Trước đây GET /organizer/orders trả 500 "organizerOrderService.listOrders is not a function".
  // Dev đã sửa (controller gọi getOrders) → giữ lại làm test hồi quy.
  test('TC_AUTH_API_199 ORGANIZER xem danh sách đơn hàng → 200 (hồi quy lỗi 500 đã sửa)', async ({ request }) => {
    const res = await request.get(`${API}/organizer/orders`, { headers: bearer(tokens.ORGANIZER) });
    expect(res.status()).toBe(200);
  });
});
