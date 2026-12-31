import { test, expect } from '../../fixtures/base.fixture.js';

test.describe('Admin Smoke Tests', () => {
  test('admin can access admin dashboard and sidebar', async ({
    adminDashboardPage,
  }) => {
    await adminDashboardPage.goto();

    await expect(adminDashboardPage.sidebar).toBeVisible();
    await expect(adminDashboardPage.sidebarLink('Dashboard')).toBeVisible();
    await expect(adminDashboardPage.sidebarLink('Quản lý người dùng')).toBeVisible();
    await expect(adminDashboardPage.sidebarLink('Quản lý sự kiện')).toBeVisible();
  });
});

