import { expect } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';

export class LoginPage extends BasePage {
  get heading() {
    return this.page.getByRole('heading', { name: 'VTICKET' });
  }

  get emailInput() {
    return this.page.locator('#email');
  }

  get passwordInput() {
    return this.page.locator('#password');
  }

  get submitButton() {
    return this.page.getByRole('button', { name: /^Đăng nhập$|^Đang đăng nhập/ });
  }

  get togglePasswordButton() {
    return this.page.getByRole('button', { name: /Hiện mật khẩu|Ẩn mật khẩu/ });
  }

  /** Thông báo lỗi (Alert role="alert", tự đóng sau 3s nên cần assert ngay) */
  get errorMessage() {
    return this.page.getByRole('alert');
  }

  get forgotPasswordLink() {
    return this.page.getByRole('link', { name: 'Quên mật khẩu?' });
  }

  get registerLink() {
    return this.page.getByRole('link', { name: 'Đăng ký' });
  }

  async goto() {
    await super.goto('/login');
  }

  /**
   * @param {string} email
   * @param {string} password
   */
  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  /** @param {string | RegExp} message */
  async expectError(message) {
    await expect(this.errorMessage).toContainText(message);
  }
}
