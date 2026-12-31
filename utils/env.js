import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const ENV = {
  baseUrl: process.env.BASE_URL || 'http://localhost:5173',
  apiUrl: process.env.API_URL || 'http://localhost:5000/api/v1',
  accounts: {
    user: {
      email: process.env.USER_EMAIL || '',
      password: process.env.USER_PASSWORD || process.env.DEFAULT_PASSWORD || '',
    },
    organizer: {
      email: process.env.ORGANIZER_EMAIL || '',
      password: process.env.ORGANIZER_PASSWORD || process.env.DEFAULT_PASSWORD || '',
    },
    admin: {
      email: process.env.ADMIN_EMAIL || '',
      password: process.env.ADMIN_PASSWORD || process.env.DEFAULT_PASSWORD || '',
    },
    /** Tùy chọn: tài khoản BANNED / chưa xác thực OTP để test thật (không có thì dùng mock) */
    banned: {
      email: process.env.BANNED_EMAIL || '',
      password: process.env.BANNED_PASSWORD || process.env.DEFAULT_PASSWORD || '',
    },
    unverified: {
      email: process.env.UNVERIFIED_EMAIL || '',
      password: process.env.UNVERIFIED_PASSWORD || process.env.DEFAULT_PASSWORD || '',
    },
  },
  /** Cho phép test tạo dữ liệu thật (đăng ký tài khoản mới) - mặc định tắt */
  allowDataCreation: process.env.E2E_ALLOW_DATA_CREATION === 'true',
};

/**
 * Lấy thông tin đăng nhập theo role và báo lỗi nếu chưa cấu hình trong .env
 * @param {'user' | 'organizer' | 'admin'} roleKey
 * @returns {{ email: string, password: string }}
 */
export function getAccountCredentials(roleKey) {
  const account = ENV.accounts[roleKey];
  if (!account?.email || !account?.password) {
    throw new Error(
      `Thiếu thông tin đăng nhập cho role "${roleKey}". Hãy tạo file .env từ .env.example và điền đầy đủ biến môi trường.`
    );
  }
  return account;
}
