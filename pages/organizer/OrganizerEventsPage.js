import { BasePage } from '../base/BasePage.js';

export class OrganizerEventsPage extends BasePage {
  get sidebar() {
    return this.page.locator('#organizer-sidebar');
  }

  /**
   * @param {string} label
   */
  sidebarLink(label) {
    return this.sidebar.getByRole('link', { name: label });
  }

  async goto() {
    await super.goto('/organizer/events');
  }
}

