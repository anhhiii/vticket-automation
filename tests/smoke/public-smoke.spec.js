import { test, expect } from '../../fixtures/base.fixture.js';

test.describe('Public Smoke Tests', () => {
  test('home page renders header navigation and guest auth actions', async ({
    homePage,
    header,
  }) => {
    await homePage.goto();

    await expect(homePage.main).toBeVisible();
    await expect(header.navLink('Trang chủ')).toBeVisible();
    await expect(header.navLink('Sự kiện')).toBeVisible();
    await expect(header.navLink('Diễn đàn')).toBeVisible();
    await expect(header.navLink('Resale')).toBeVisible();
    await expect(header.loginLink).toBeVisible();
    await expect(header.registerLink).toBeVisible();
  });

  test('events page displays filter bar and sort selector', async ({
    eventListPage,
  }) => {
    await eventListPage.goto();

    await expect(eventListPage.allCategoryButton).toBeVisible();
    await expect(eventListPage.sortSelect).toBeVisible();
  });

  test('login page renders form controls and links', async ({ loginPage }) => {
    await loginPage.goto();

    await expect(loginPage.heading).toBeVisible();
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
  });
});

