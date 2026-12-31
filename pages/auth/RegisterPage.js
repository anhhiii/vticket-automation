import { expect } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';

export class RegisterPage extends BasePage {
  get fullNameInput() {
    return this.page.locator('#fullName');
  }

  get emailInput() {
    return this.page.locator('#email');
  }

  get passwordInput() {
    return this.page.locator('#password');
  }

  get confirmPasswordInput() {
    return this.page.locator('#confirmPassword');
  }

  get agreeCheckbox() {
    return this.page.locator('#agreedToPolicy');
  }

  get submitButton() {
    return this.page.getByRole('button', { name: /^Đăng ký$|^Đang đăng ký/ });
  }

  get errorMessage() {
    return this.page.getByRole('alert');
  }

  get loginLink() {
    return this.page.getByRole('link', { name: 'Đăng nhập' });
  }

  async goto() {
    await super.goto('/register');
  }

  /**
   * Điền form đăng ký. Mặc định tick "Đồng ý điều khoản" và nhấn Đăng ký.
   * @param {{ fullName: string, email: string, password: string, confirmPassword?: string, agree?: boolean, submit?: boolean }} data
   */
  async register({
    fullName,
    email,
    password,
    confirmPassword = password,
    agree = true,
    submit = true,
  }) {
    await this.fullNameInput.fill(fullName);
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.confirmPasswordInput.fill(confirmPassword);
    if (agree) await this.agreeCheckbox.check();
    if (submit) await this.submitButton.click();
  }

  /** @param {string | RegExp} message */
  async expectError(message) {
    await expect(this.errorMessage).toContainText(message);
  }
}
