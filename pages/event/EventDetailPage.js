import { BasePage } from '../base/BasePage.js';

export class EventDetailPage extends BasePage {
  get buyButton() {
    return this.page.getByRole('button', {
      name: /Chọn vé ngay|Chọn suất & vé/,
    });
  }

  /**
   * @param {string} idOrSlug
   */
  async goto(idOrSlug) {
    await super.goto(`/events/${encodeURIComponent(idOrSlug)}`);
  }

  async startBooking() {
    await this.buyButton.click();
  }
}

