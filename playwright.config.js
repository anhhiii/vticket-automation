import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '.env') });

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },

  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.js/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'guest',
      testMatch: /public-smoke\.spec\.js|auth\/.*\.spec\.js/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Kiểm thử API thuần (không cần trình duyệt): xác thực & phân quyền ở tầng BE
      name: 'api',
      testMatch: /api\/.*\.spec\.js/,
      dependencies: ['setup'],
    },
    {
      // RBAC / session trên giao diện: mỗi spec tự chọn storageState theo vai trò
      name: 'rbac',
      testMatch: /rbac\/.*\.spec\.js/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'user',
      testMatch: /user-smoke\.spec\.js|booking\/.*\.spec\.js|resale\/.*\.spec\.js|profile\/.*\.spec\.js|events\/.*\.spec\.js/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: path.resolve(__dirname, '.auth/user.json'),
      },
    },
    {
      name: 'organizer',
      testMatch: /organizer-smoke\.spec\.js|organizer\/.*\.spec\.js/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: path.resolve(__dirname, '.auth/organizer.json'),
      },
    },
    {
      name: 'admin',
      testMatch: /admin-smoke\.spec\.js|admin\/.*\.spec\.js/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: path.resolve(__dirname, '.auth/admin.json'),
      },
    },
  ],
});

