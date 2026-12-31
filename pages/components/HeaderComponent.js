import { expect } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';

export class HeaderComponent extends BasePage {
  get root() {
    return this.page.locator('header');
  }

  get logoLink() {
    return this.root.getByRole('link', { name: /VTICKET/i });
  }

  get searchInput() {
    return this.root
      .locator('form[role="search"] input[aria-label="Tìm kiếm sự kiện"]')
      .first();
  }

  get loginLink() {
    return this.root.getByRole('link', { name: 'Đăng nhập' });
  }

  get registerLink() {
    return this.root.getByRole('link', { name: 'Đăng ký' });
  }

  get accountMenuButton() {
    return this.root.getByRole('button', { name: 'Menu tài khoản' });
  }

  get accountMenu() {
    return this.page.getByRole('menu');
  }

  get logoutButton() {
    return this.accountMenu.getByRole('button', { name: 'Đăng xuất' });
  }

  /**
   * @param {'Trang chủ' | 'Sự kiện' | 'Diễn đàn' | 'Resale'} label
   */
  navLink(label) {
    return this.root.locator('nav').getByRole('link', { name: label, exact: true });
  }

  /**
   * Tìm kiếm sự kiện từ thanh tìm kiếm trên Header
   * @param {string} keyword
   */
  async searchEvent(keyword) {
    await this.searchInput.fill(keyword);
    await this.searchInput.press('Enter');
  }

  async openAccountMenu() {
    await this.accountMenuButton.click();
    await expect(this.accountMenu).toBeVisible();
  }

  /**
   * Mở menu tài khoản và điều hướng tới mục tương ứng
   * @param {string} label
   */
  async navigateFromAccountMenu(label) {
    await this.openAccountMenu();
    await this.accountMenu.getByRole('link', { name: label }).click();
  }

  async logout() {
    await this.openAccountMenu();
    await this.logoutButton.click();
  }
}

