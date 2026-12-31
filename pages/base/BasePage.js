import { expect } from '@playwright/test';

export class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  /**
   * Điều hướng tới path tương đối (dựa trên baseURL trong playwright.config.js)
   * @param {string} path
   */
  async goto(path = '/') {
    await this.page.goto(path);
  }

  get alertBanner() {
    return this.page.getByRole('alert');
  }

  get dialog() {
    return this.page.getByRole('dialog');
  }

  /**
   * Kiểm tra URL hiện tại khớp chuỗi hoặc regex
   * @param {string | RegExp} expected
   */
  async expectUrl(expected) {
    await expect(this.page).toHaveURL(expected);
  }
}

