import { BasePage } from '../base/BasePage.js';

export class OrderSuccessPage extends BasePage {
  get successHeading() {
    return this.page.getByRole('heading', { name: 'Đặt vé thành công' });
  }

  get myTicketsLink() {
    return this.page.getByRole('link', { name: 'Xem vé của tôi' });
  }

  get orderDetailLink() {
    return this.page.getByRole('link', { name: 'Chi tiết đơn hàng' });
  }

  /**
   * @param {string} orderId
   */
  async goto(orderId) {
    await super.goto(`/orders/${encodeURIComponent(orderId)}/success`);
  }
}

