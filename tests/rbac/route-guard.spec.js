import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../../fixtures/base.fixture.js';
import { PROTECTED_PAGES, PUBLIC_PAGES } from '../../utils/rbacMatrix.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storage = (role) => path.resolve(__dirname, `../../.auth/${role}.json`);

const pathnameIs = (expected) => (url) => url.pathname === expected;

/**
 * Với mỗi vai trò, duyệt toàn bộ ma trận trang được bảo vệ:
 *  - vai trò được phép  → ở lại đúng trang (không bị chuyển hướng)
 *  - vai trò khác       → chuyển sang /403
 *  - guest              → chuyển sang /login
 */
const SUBJECTS = [
  { label: 'Guest', role: null, storageState: { cookies: [], origins: [] } },
  { label: 'USER', role: 'USER', storageState: storage('user') },
  { label: 'ORGANIZER', role: 'ORGANIZER', storageState: storage('organizer') },
  { label: 'ADMIN', role: 'ADMIN', storageState: storage('admin') },
];

for (const subject of SUBJECTS) {
  test.describe(`RBAC – route guard (${subject.label})`, () => {
    test.use({ storageState: subject.storageState });

    for (const route of PROTECTED_PAGES) {
      const isAllowed = subject.role && route.allowed.includes(subject.role);

      let expectation;
      if (!subject.role) expectation = 'bị chuyển về trang Đăng nhập';
      else if (isAllowed) expectation = 'được truy cập';
      else expectation = 'bị chuyển sang trang 403';

      test(`TC_AUTH_024/025 ${subject.label} vào "${route.name}" (${route.path}) → ${expectation}`, async ({
        page,
        page403,
      }) => {
        await page.goto(route.path);

        if (!subject.role) {
          await expect(page).toHaveURL(pathnameIs('/login'));
        } else if (isAllowed) {
          await expect(page).toHaveURL(pathnameIs(route.path));
          await expect(page.getByRole('heading', { name: 'Truy cập bị từ chối' })).toHaveCount(0);
        } else {
          await page403.expectShown();
        }
      });
    }

    for (const route of PUBLIC_PAGES) {
      test(`TC_AUTH_024d ${subject.label} xem trang công khai "${route.name}" → không bị chặn`, async ({ page }) => {
        await page.goto(route.path);
        await expect(page).toHaveURL(pathnameIs(route.path));
      });
    }
  });
}

test.describe('RBAC – menu tài khoản trên Header theo vai trò', () => {
  test.describe('USER', () => {
    test.use({ storageState: storage('user') });
    test('TC_AUTH_025m USER thấy "Hồ sơ cá nhân", "Vé của tôi", "Đăng ký làm BTC"; không thấy mục quản trị', async ({
      homePage,
      header,
    }) => {
      await homePage.goto();
      await header.openAccountMenu();
      const menu = header.accountMenu;
      await expect(menu.getByRole('link', { name: 'Hồ sơ cá nhân' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Vé của tôi' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Đăng ký làm BTC' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Trang quản trị' })).toHaveCount(0);
      await expect(menu.getByRole('link', { name: 'Quản lý sự kiện' })).toHaveCount(0);
    });
  });

  test.describe('ORGANIZER', () => {
    test.use({ storageState: storage('organizer') });
    test('TC_AUTH_025m ORGANIZER thấy "Quản lý sự kiện", "Hồ sơ cá nhân"; không thấy "Vé của tôi", "Đăng ký làm BTC"', async ({
      homePage,
      header,
    }) => {
      await homePage.goto();
      await header.openAccountMenu();
      const menu = header.accountMenu;
      await expect(menu.getByRole('link', { name: 'Quản lý sự kiện' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Hồ sơ cá nhân' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Vé của tôi' })).toHaveCount(0);
      await expect(menu.getByRole('link', { name: 'Đăng ký làm BTC' })).toHaveCount(0);
    });
  });

  test.describe('ADMIN', () => {
    test.use({ storageState: storage('admin') });
    test('TC_AUTH_025m ADMIN chỉ thấy "Trang quản trị"; không thấy "Vé của tôi"', async ({ homePage, header }) => {
      await homePage.goto();
      await header.openAccountMenu();
      const menu = header.accountMenu;
      await expect(menu.getByRole('link', { name: 'Trang quản trị' })).toBeVisible();
      await expect(menu.getByRole('link', { name: 'Vé của tôi' })).toHaveCount(0);
    });
  });
});
