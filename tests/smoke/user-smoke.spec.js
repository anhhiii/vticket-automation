import { test, expect } from '../../fixtures/base.fixture.js';

test.describe('Customer (USER) Smoke Tests', () => {
  test('authenticated user sees account menu on home page', async ({
    homePage,
    header,
  }) => {
    await homePage.goto();

    await expect(header.accountMenuButton).toBeVisible();
    await header.openAccountMenu();
    await expect(header.accountMenu.getByRole('link', { name: 'Vé của tôi' })).toBeVisible();
    await expect(header.accountMenu.getByRole('link', { name: 'Hồ sơ cá nhân' })).toBeVisible();
  });

  test('my tickets page loads with filter tabs', async ({ myTicketsPage }) => {
    await myTicketsPage.goto();

    await expect(myTicketsPage.heading).toBeVisible();
    await expect(myTicketsPage.filterButton('Tất cả')).toBeVisible();
    await expect(myTicketsPage.filterButton('Có thể bán lại')).toBeVisible();
    await expect(myTicketsPage.filterButton('Đang bán lại')).toBeVisible();
    await expect(myTicketsPage.filterButton('Đã check-in')).toBeVisible();
  });

  test('user cannot access admin dashboard', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/403|\/$/);
  });
});

