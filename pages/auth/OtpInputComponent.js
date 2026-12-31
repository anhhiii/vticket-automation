/**
 * Thành phần nhập OTP 6 ô (OtpInput) dùng chung cho trang Xác thực OTP và Quên mật khẩu (bước 2).
 */
export class OtpInputComponent {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
  }

  get boxes() {
    return this.page.getByLabel(/^Mã OTP số \d$/);
  }

  /** Giá trị hiện có trong 6 ô, ghép thành chuỗi */
  async value() {
    const values = await this.boxes.evaluateAll((els) => els.map((e) => e.value));
    return values.join('');
  }

  /**
   * Gõ lần lượt từng ký tự bằng bàn phím (đúng hành vi người dùng: tự nhảy ô kế tiếp).
   * @param {string} code
   */
  async type(code) {
    await this.boxes.first().click();
    if (code) await this.page.keyboard.type(code);
  }

  /** Dán nguyên chuỗi (clipboard paste) vào ô đầu tiên. */
  async paste(text) {
    await this.boxes.first().click();
    await this.boxes.first().evaluate((el, t) => {
      const dt = new DataTransfer();
      dt.setData('text/plain', t);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    }, text);
  }
}
