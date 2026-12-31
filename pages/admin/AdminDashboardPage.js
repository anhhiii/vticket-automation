import { BasePage } from '../base/BasePage.js';

export class AdminDashboardPage extends BasePage {
  get sidebar() {
    return this.page.locator('aside');
  }

  /**
   * @param {string} label
   */
  sidebarLink(label) {
    return this.sidebar.getByRole('link', { name: label });
  }

  async goto() {
    await super.goto('/admin/dashboard');
  }
}

