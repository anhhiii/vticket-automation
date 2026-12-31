import { BasePage } from '../base/BasePage.js';

export class EventListPage extends BasePage {
  get allCategoryButton() {
    return this.page.getByRole('button', { name: 'Tất cả', exact: true });
  }

  /**
   * @param {string} categoryName
   */
  categoryButton(categoryName) {
    return this.page.getByRole('button', { name: categoryName, exact: true });
  }

  get sortSelect() {
    return this.page.locator('main select').first();
  }

  get eventCards() {
    return this.page.locator('main div.group');
  }

  /**
   * @param {string} title
   */
  eventCardByTitle(title) {
    return this.eventCards.filter({ hasText: title }).first();
  }

  async goto() {
    await super.goto('/events');
  }

  /**
   * @param {'startAt_asc' | 'createdAt_desc' | 'name_asc'} value
   */
  async sortBy(value) {
    await this.sortSelect.selectOption(value);
  }

  /**
   * @param {string} title
   */
  async openEventDetail(title) {
    await this.eventCardByTitle(title).getByRole('link', { name: 'Xem chi tiết' }).click();
  }
}

