import { ENV } from './env.js';

/**
 * Gọi API đăng nhập VTicket để lấy token & thông tin user phục vụ auth setup hoặc API seeding.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ token: string, user: object }>}
 */
export async function apiLogin(request, email, password) {
  const response = await request.post(`${ENV.apiUrl}/auth/login`, {
    data: { email, password },
  });

  if (!response.ok()) {
    const body = await response.text();
    throw new Error(`API login failed (${response.status()}) for ${email}: ${body}`);
  }

  const json = await response.json();
  const token = json?.data?.token;
  const user = json?.data?.user;

  if (!token || !user) {
    throw new Error(`API login response missing token/user for ${email}`);
  }

  return { token, user };
}

