import { test as setup } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENV, getAccountCredentials } from '../utils/env.js';
import { apiLogin } from '../utils/apiHelper.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const authDir = path.resolve(__dirname, '../.auth');

/**
 * Token đã lưu phải còn hạn ít nhất chừng này mới được dùng lại,
 * để không hết hạn giữa chừng khi cả bộ test đang chạy (access token của VTicket sống 1 giờ).
 */
const MIN_REMAINING_MS = 20 * 60 * 1000;

/** Đặt E2E_FORCE_LOGIN=true để luôn đăng nhập lại, bỏ qua token đã lưu. */
const FORCE_LOGIN = process.env.E2E_FORCE_LOGIN === 'true';

/** Đọc payload JWT (không kiểm tra chữ ký – việc đó do BE làm ở bước xác minh). */
function decodeJwt(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

/** Lấy { token, user } từ .auth/<role>.json nếu có, ngược lại null. */
function readSavedSession(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const state = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const items = state.origins?.find((o) => o.origin === new URL(ENV.baseUrl).origin)?.localStorage ?? [];
    const token = items.find((i) => i.name === 'token')?.value;
    const user = JSON.parse(items.find((i) => i.name === 'user')?.value ?? 'null');
    return token && user ? { token, user } : null;
  } catch {
    return null;
  }
}

/**
 * Token đã lưu chỉ được dùng lại khi đủ cả 4 điều kiện:
 *  1. đúng tài khoản đang cấu hình trong .env (phòng khi đổi tài khoản test),
 *  2. đúng vai trò mong đợi,
 *  3. còn hạn ít nhất MIN_REMAINING_MS,
 *  4. BE vẫn chấp nhận (gọi một API cần đăng nhập, KHÔNG thuộc authLimiter → không tốn lượt đăng nhập).
 * @returns {Promise<string | null>} lý do không dùng lại được, hoặc null nếu dùng lại được
 */
async function whyNotReusable(request, saved, { email, role }) {
  if (!saved) return 'chưa có phiên đã lưu';
  if (saved.user.email?.toLowerCase() !== email.toLowerCase()) return 'tài khoản trong .env đã thay đổi';
  if (saved.user.role !== role) return `vai trò đã lưu là ${saved.user.role}`;

  const exp = decodeJwt(saved.token)?.exp;
  if (!exp) return 'token không đọc được';
  const remainingMs = exp * 1000 - Date.now();
  if (remainingMs < MIN_REMAINING_MS) return `token chỉ còn ${Math.max(0, Math.round(remainingMs / 60000))} phút`;

  const res = await request.get(`${ENV.apiUrl}/notifications/unread-count`, {
    headers: { Authorization: `Bearer ${saved.token}` },
  });
  if (!res.ok()) return `BE từ chối token (HTTP ${res.status()})`;
  return null;
}

/**
 * Chuẩn bị storageState cho một vai trò:
 *  – dùng lại token đã lưu nếu còn tốt (tiết kiệm lượt đăng nhập, tránh 429 của authLimiter 30 lần/15 phút/IP);
 *  – nếu không, đăng nhập qua API rồi ghi token + user vào localStorage đúng chuẩn AuthContext của VTicket.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {'user' | 'organizer' | 'admin'} roleKey
 */
async function authenticateRole(page, request, roleKey) {
  const { email, password } = getAccountCredentials(roleKey);
  const file = path.join(authDir, `${roleKey}.json`);

  if (!FORCE_LOGIN) {
    const reason = await whyNotReusable(request, readSavedSession(file), { email, role: roleKey.toUpperCase() });
    if (!reason) {
      setup.info().annotations.push({ type: 'auth', description: `Dùng lại phiên ${roleKey} đã lưu` });
      return;
    }
    setup.info().annotations.push({ type: 'auth', description: `Đăng nhập lại ${roleKey}: ${reason}` });
  }

  const { token, user } = await apiLogin(request, email, password);

  await page.goto('/');
  await page.evaluate(
    ({ authToken, authUser }) => {
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(authUser));
    },
    { authToken: token, authUser: user }
  );

  fs.mkdirSync(authDir, { recursive: true });
  await page.context().storageState({ path: file });
}

setup('authenticate as USER', async ({ page, request }) => {
  await authenticateRole(page, request, 'user');
});

setup('authenticate as ORGANIZER', async ({ page, request }) => {
  await authenticateRole(page, request, 'organizer');
});

setup('authenticate as ADMIN', async ({ page, request }) => {
  await authenticateRole(page, request, 'admin');
});
