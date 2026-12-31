import { test, expect } from '../../fixtures/base.fixture.js';

test.describe('Organizer Smoke Tests', () => {
  test('organizer can access event management panel', async ({
    organizerEventsPage,
  }) => {
    await organizerEventsPage.goto();

    await expect(organizerEventsPage.sidebar).toBeVisible();
    await expect(organizerEventsPage.sidebarLink('Quản lý sự kiện')).toBeVisible();
    await expect(organizerEventsPage.sidebarLink('Quản lý vé')).toBeVisible();
    await expect(organizerEventsPage.sidebarLink('Quản lý check-in')).toBeVisible();
  });
});

