import { expect } from '@playwright/test';
import { BasePage } from '../base/BasePage.js';

export class Page403 extends BasePage {
  get heading() {
    return this.page.getByRole('heading', { name: 'Truy cập bị từ chối' });
  }

  async expectShown() {
    await expect(this.page).toHaveURL(/\/403$/);
    await expect(this.heading).toBeVisible();
  }
}
