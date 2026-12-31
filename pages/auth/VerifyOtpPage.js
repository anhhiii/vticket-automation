import { expect } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';
import { OtpInputComponent } from './OtpInputComponent.js';

export class VerifyOtpPage extends BasePage {
  constructor(page) {
    super(page);
    this.otp = new OtpInputComponent(page);
  }

  get submitButton() {
    return this.page.getByRole('button', { name: /^Xác thực OTP$|^Đang xác thực/ });
  }

  get resendButton() {
    return this.page.getByRole('button', { name: 'Gửi lại' });
  }

  get backToLoginLink() {
    return this.page.getByRole('link', { name: 'Quay lại đăng nhập' });
  }

  get alert() {
    return this.page.getByRole('alert');
  }

  async goto() {
    await super.goto('/verify-otp');
  }

  /** @param {string | RegExp} message */
  async expectAlert(message) {
    await expect(this.alert.filter({ hasText: message })).toBeVisible();
  }
}
