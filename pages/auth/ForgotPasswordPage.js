import { expect } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';
import { OtpInputComponent } from './OtpInputComponent.js';

/** Trang Quên mật khẩu gồm 3 bước: (1) nhập Email → (2) nhập OTP → (3) đặt mật khẩu mới. */
export class ForgotPasswordPage extends BasePage {
  constructor(page) {
    super(page);
    this.otp = new OtpInputComponent(page);
  }

  // ---- Bước 1
  get step1Heading() {
    return this.page.getByRole('heading', { name: 'Quên mật khẩu' });
  }
  get emailInput() {
    return this.page.getByPlaceholder('example@vticket.com');
  }
  get sendCodeButton() {
    return this.page.getByRole('button', { name: /^Gửi mã xác thực$|^Đang gửi mã/ });
  }

  // ---- Bước 2
  get step2Heading() {
    return this.page.getByRole('heading', { name: 'Nhập mã OTP' });
  }
  get changeEmailButton() {
    return this.page.getByRole('button', { name: 'Đổi email' });
  }
  get resendButton() {
    return this.page.getByRole('button', { name: /^Gửi lại OTP$|^Gửi lại sau \d+s$|^Đang gửi\.\.\.$/ });
  }
  get confirmOtpButton() {
    return this.page.getByRole('button', { name: /^Xác nhận OTP$|^Đang xác thực/ });
  }

  // ---- Bước 3
  get step3Heading() {
    return this.page.getByRole('heading', { name: 'Đặt lại mật khẩu' });
  }
  get newPasswordInput() {
    return this.page.getByPlaceholder('Nhập mật khẩu mới');
  }
  get confirmPasswordInput() {
    return this.page.getByPlaceholder('Nhập lại mật khẩu mới');
  }
  get savePasswordButton() {
    return this.page.getByRole('button', { name: /^Lưu mật khẩu mới$|^Đang xử lý/ });
  }

  get alert() {
    return this.page.getByRole('alert');
  }

  async goto() {
    await super.goto('/forgot-password');
  }

  /** @param {string} email */
  async submitEmail(email) {
    await this.emailInput.fill(email);
    await this.sendCodeButton.click();
  }

  /** @param {string} code */
  async submitOtp(code) {
    await this.otp.type(code);
    await this.confirmOtpButton.click();
  }

  /**
   * @param {string} password
   * @param {string} [confirm]
   */
  async submitNewPassword(password, confirm = password) {
    await this.newPasswordInput.fill(password);
    await this.confirmPasswordInput.fill(confirm);
    await this.savePasswordButton.click();
  }

  /** @param {string | RegExp} message */
  async expectAlert(message) {
    await expect(this.alert.filter({ hasText: message })).toBeVisible();
  }
}
