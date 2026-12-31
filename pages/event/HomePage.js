import { BasePage } from '../base/BasePage.js';

export class HomePage extends BasePage {
  get main() {
    return this.page.getByRole('main');
  }

  async goto() {
    await super.goto('/');
  }
}

