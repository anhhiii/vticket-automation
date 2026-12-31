import { BasePage } from '../base/BasePage.js';

export class MyTicketsPage extends BasePage {
  get heading() {
    return this.page.getByRole('heading', { name: 'Vé của tôi' });
  }

  /**
   * @param {'Tất cả' | 'Có thể bán lại' | 'Đang bán lại' | 'Đã check-in'} label
   */
  filterButton(label) {
    return this.page.getByRole('button', { name: label, exact: true });
  }

  get exploreEventsLink() {
    return this.page.getByRole('link', { name: 'Khám phá sự kiện' });
  }

  async goto() {
    await super.goto('/my-tickets');
  }
}

