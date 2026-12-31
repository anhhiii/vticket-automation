import { test as base, expect } from '@playwright/test';
import { HeaderComponent } from '../pages/components/HeaderComponent.js';
import { LoginPage } from '../pages/auth/LoginPage.js';
import { RegisterPage } from '../pages/auth/RegisterPage.js';
import { HomePage } from '../pages/event/HomePage.js';
import { EventListPage } from '../pages/event/EventListPage.js';
import { EventDetailPage } from '../pages/event/EventDetailPage.js';
import { BookingPage } from '../pages/event/BookingPage.js';
import { OrderPage } from '../pages/ticket/OrderPage.js';
import { OrderSuccessPage } from '../pages/ticket/OrderSuccessPage.js';
import { MyTicketsPage } from '../pages/ticket/MyTicketsPage.js';
import { OrganizerEventsPage } from '../pages/organizer/OrganizerEventsPage.js';
import { VerifyOtpPage } from '../pages/auth/VerifyOtpPage.js';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage.js';
import { Page403 } from '../pages/errors/Page403.js';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage.js';

/**
 * @typedef {Object} VTicketFixtures
 * @property {HeaderComponent} header
 * @property {LoginPage} loginPage
 * @property {RegisterPage} registerPage
 * @property {HomePage} homePage
 * @property {EventListPage} eventListPage
 * @property {EventDetailPage} eventDetailPage
 * @property {BookingPage} bookingPage
 * @property {OrderPage} orderPage
 * @property {OrderSuccessPage} orderSuccessPage
 * @property {MyTicketsPage} myTicketsPage
 * @property {OrganizerEventsPage} organizerEventsPage
 * @property {VerifyOtpPage} verifyOtpPage
 * @property {ForgotPasswordPage} forgotPasswordPage
 * @property {Page403} page403
 * @property {AdminDashboardPage} adminDashboardPage
 */

/**
 * @type {import('@playwright/test').TestType<
 *   import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions & VTicketFixtures,
 *   import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions
 * >}
 */
export const test = base.extend({
  header: async ({ page }, use) => {
    await use(new HeaderComponent(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  eventListPage: async ({ page }, use) => {
    await use(new EventListPage(page));
  },
  eventDetailPage: async ({ page }, use) => {
    await use(new EventDetailPage(page));
  },
  bookingPage: async ({ page }, use) => {
    await use(new BookingPage(page));
  },
  orderPage: async ({ page }, use) => {
    await use(new OrderPage(page));
  },
  orderSuccessPage: async ({ page }, use) => {
    await use(new OrderSuccessPage(page));
  },
  myTicketsPage: async ({ page }, use) => {
    await use(new MyTicketsPage(page));
  },
  organizerEventsPage: async ({ page }, use) => {
    await use(new OrganizerEventsPage(page));
  },
  verifyOtpPage: async ({ page }, use) => {
    await use(new VerifyOtpPage(page));
  },
  forgotPasswordPage: async ({ page }, use) => {
    await use(new ForgotPasswordPage(page));
  },
  page403: async ({ page }, use) => {
    await use(new Page403(page));
  },
  adminDashboardPage: async ({ page }, use) => {
    await use(new AdminDashboardPage(page));
  },
});

export { expect };

