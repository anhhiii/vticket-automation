import { BasePage } from '../base/BasePage.js';

export class BookingPage extends BasePage {
  get waitingRoomHeading() {
    return this.page.getByRole('heading', { name: 'Bạn đang ở trong phòng chờ' });
  }

  get sessionSelect() {
    return this.page.getByLabel('Chọn suất diễn');
  }

  get seatMapSvg() {
    return this.page.locator('svg[role="group"][aria-label="Sơ đồ ghế"]');
  }

  get refreshSeatsButton() {
    return this.page.getByRole('button', { name: 'Cập nhật ghế' });
  }

  get continueButton() {
    return this.page.getByRole('button', { name: /Tiếp tục đặt vé/ });
  }

  get restartButton() {
    return this.page.getByRole('button', { name: 'Bắt đầu lại' });
  }

  /**
   * @param {string} zoneName
   */
  zoneButton(zoneName) {
    return this.seatMapSvg.locator(`g.booking-zone[aria-label="Khu vực ${zoneName}"]`);
  }

  /**
   * Chọn ghế còn trống theo tên khu vực/nhãn ghế (ví dụ "A1")
   * @param {string} seatLabel
   */
  availableSeat(seatLabel) {
    return this.seatMapSvg.getByRole('button', {
      name: new RegExp(`Ghế .*${seatLabel}.*còn trống`),
    });
  }

  /**
   * @param {string} ticketTypeName
   */
  increaseQuantityButton(ticketTypeName) {
    return this.page.getByRole('button', { name: `Tăng số lượng ${ticketTypeName}` });
  }

  /**
   * @param {string} ticketTypeName
   */
  decreaseQuantityButton(ticketTypeName) {
    return this.page.getByRole('button', { name: `Giảm số lượng ${ticketTypeName}` });
  }

  /**
   * @param {string} ticketTypeName
   */
  quantityDisplay(ticketTypeName) {
    return this.page.locator(`[aria-label="Số lượng ${ticketTypeName}"]`);
  }

  /**
   * @param {string} idOrSlug
   */
  async goto(idOrSlug) {
    await super.goto(`/events/${encodeURIComponent(idOrSlug)}/booking`);
  }

  /**
   * Chọn số lượng vé cho một hạng vé (AUTO/standing)
   * @param {string} ticketTypeName
   * @param {number} count
   */
  async selectTicketQuantity(ticketTypeName, count) {
    for (let i = 0; i < count; i += 1) {
      await this.increaseQuantityButton(ticketTypeName).click();
    }
  }
}

