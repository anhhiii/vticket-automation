import { BasePage } from '../base/BasePage.js';

export class OrderPage extends BasePage {
  get heading() {
    return this.page.getByRole('heading', {
      name: /Thông tin giữ vé|Thanh toán đơn hàng/,
    });
  }

  get fullNameInput() {
    return this.page.locator('#buyer-fullName');
  }

  get phoneInput() {
    return this.page.locator('#buyer-phone');
  }

  get emailInput() {
    return this.page.locator('#buyer-email');
  }

  get termsCheckbox() {
    return this.page.getByRole('checkbox');
  }

  get payWithSepayButton() {
    return this.page.getByRole('button', { name: /Thanh toán qua SePay/ });
  }

  get leaveDialogCancelOrderButton() {
    return this.dialog.getByRole('button', { name: 'Hủy đơn' });
  }

  get leaveDialogStayButton() {
    return this.dialog.getByRole('button', { name: 'Ở lại' });
  }

  /**
   * @param {string} orderId
   */
  async goto(orderId) {
    await super.goto(`/orders/${encodeURIComponent(orderId)}`);
  }

  /**
   * @param {{ fullName?: string, phone?: string, email?: string }} info
   */
  async fillBuyerInfo({ fullName, phone, email }) {
    if (fullName !== undefined) await this.fullNameInput.fill(fullName);
    if (phone !== undefined) await this.phoneInput.fill(phone);
    if (email !== undefined) await this.emailInput.fill(email);
  }

  async agreeTermsAndPay() {
    await this.termsCheckbox.check();
    await this.payWithSepayButton.click();
  }
}

