import { test, expect } from '../../fixtures/base.fixture.js';
import { getAccountCredentials, ENV } from '../../utils/env.js';
import { mockApi, trackRequests } from '../../utils/mockApi.js';
import {
  uniqueEmail,
  MESSAGES,
  FULL_NAME_CASES,
  REGISTER_PASSWORD_CASES,
} from '../../utils/testData.js';

const REGISTER_API = '**/auth/register';
const VALID = { fullName: 'Nguyễn Văn Test', password: 'Test@12345' };

test.describe('Đăng ký – luồng FE (mock BE)', () => {
  test('TC_AUTH_011 đăng ký thành công → sang trang Xác thực OTP, email được chuẩn hoá chữ thường', async ({
    registerPage,
    page,
  }) => {
    const calls = [];
    await mockApi(page, REGISTER_API, { status: 201, message: 'Đăng ký thành công', calls });
    const email = `NewUser_${Date.now()}@VTicket.com`;

    await registerPage.goto();
    await registerPage.register({ ...VALID, email });

    await expect(page).toHaveURL(/\/verify-otp$/);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ fullName: VALID.fullName, email, password: VALID.password });
  });

  test('TC_AUTH_011b chưa tick "Đồng ý điều khoản" → báo lỗi, KHÔNG gọi API', async ({ registerPage, page }) => {
    const calls = trackRequests(page, /\/auth\/register/);
    await registerPage.goto();
    await registerPage.register({ ...VALID, email: uniqueEmail(), agree: false });

    await registerPage.expectError(MESSAGES.agreeRequired);
    expect(calls.count()).toBe(0);
    await expect(page).toHaveURL(/\/register$/);
  });

  test('TC_AUTH_011c bỏ trống từng trường bắt buộc → trình duyệt chặn submit', async ({ registerPage, page }) => {
    const calls = trackRequests(page, /\/auth\/register/);
    await registerPage.goto();
    await registerPage.agreeCheckbox.check();
    await registerPage.submitButton.click();
    expect(await registerPage.fullNameInput.evaluate((el) => el.validity.valueMissing)).toBe(true);

    await registerPage.fullNameInput.fill('An');
    await registerPage.submitButton.click();
    expect(await registerPage.emailInput.evaluate((el) => el.validity.valueMissing)).toBe(true);

    await registerPage.emailInput.fill('abc-khong-hop-le');
    await registerPage.submitButton.click();
    expect(await registerPage.emailInput.evaluate((el) => el.validity.typeMismatch)).toBe(true);

    expect(calls.count()).toBe(0);
  });

  test('TC_AUTH_011d trạng thái "Đang đăng ký..." khoá nút khi đang gửi', async ({ registerPage, page }) => {
    await mockApi(page, REGISTER_API, { status: 201, delayMs: 1500 });
    await registerPage.goto();
    await registerPage.register({ ...VALID, email: uniqueEmail() });

    await expect(registerPage.submitButton).toHaveText('Đang đăng ký...');
    await expect(registerPage.submitButton).toBeDisabled();
  });

  test('TC_AUTH_011e liên kết "Đăng nhập" về trang Đăng nhập', async ({ registerPage, page }) => {
    await registerPage.goto();
    await registerPage.loginLink.click();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('Đăng ký – giá trị bị từ chối (FE chặn hoặc BE trả lỗi, không tạo dữ liệu)', () => {
  test('TC_AUTH_012 Email đã tồn tại → 409 "Email này đã được sử dụng"', async ({ registerPage, page }) => {
    const { email } = getAccountCredentials('user');
    await registerPage.goto();
    await registerPage.register({ ...VALID, email });

    await registerPage.expectError(MESSAGES.emailTaken);
    await expect(page).toHaveURL(/\/register$/);
  });

  test('TC_AUTH_012b Email trùng nhưng khác hoa/thường vẫn bị coi là trùng', async ({ registerPage }) => {
    const { email } = getAccountCredentials('user');
    await registerPage.goto();
    await registerPage.register({ ...VALID, email: email.toUpperCase() });

    await registerPage.expectError(MESSAGES.emailTaken);
  });

  test('TC_AUTH_015 Password và Confirm không khớp → "Mật khẩu xác nhận không khớp"', async ({ registerPage, page }) => {
    await registerPage.goto();
    await registerPage.register({ ...VALID, email: uniqueEmail(), confirmPassword: 'Test@99999' });

    await registerPage.expectError(MESSAGES.confirmMismatch);
    await expect(page).toHaveURL(/\/register$/);
  });

  test('TC_AUTH_015b Confirm khác Password đúng 1 ký tự (BVA) vẫn bị từ chối', async ({ registerPage }) => {
    await registerPage.goto();
    await registerPage.register({ ...VALID, email: uniqueEmail(), confirmPassword: `${VALID.password}x` });
    await registerPage.expectError(MESSAGES.confirmMismatch);
  });

  // ---- BVA: Họ và tên (giá trị KHÔNG hợp lệ → FE chặn ngay, không tạo user)
  for (const c of FULL_NAME_CASES.filter((x) => !x.valid && x.value.trim() !== '')) {
    test(`TC_AUTH_013 Họ tên ${c.title} → bị từ chối`, async ({ registerPage, page }) => {
      await registerPage.goto();
      await registerPage.register({ ...VALID, fullName: c.value, email: uniqueEmail() });

      await registerPage.expectError(MESSAGES.nameTooShortFE);
      await expect(page).toHaveURL(/\/register$/);
    });
  }

  // ---- BVA + EP: Mật khẩu theo chính sách (biên 8 ký tự; thiếu HOA / số / ký tự đặc biệt)
  for (const c of REGISTER_PASSWORD_CASES.filter((x) => !x.valid)) {
    test(`TC_AUTH_014 Mật khẩu ${c.title} → bị từ chối`, async ({ registerPage, page }) => {
      await registerPage.goto();
      await registerPage.register({ fullName: VALID.fullName, email: uniqueEmail(), password: c.value });

      await registerPage.expectError(c.error);
      await expect(page).toHaveURL(/\/register$/);
    });
  }

  test('TC_AUTH_013c Email thiếu TLD ("a@b") qua được kiểm tra của trình duyệt nhưng bị từ chối "sai định dạng"', async ({
    registerPage,
  }) => {
    await registerPage.goto();
    await registerPage.register({ ...VALID, email: 'a@b' });
    await registerPage.expectError(MESSAGES.emailBadFormat);
  });
});

test.describe('Đăng ký – biên HỢP LỆ (tạo tài khoản thật, cần E2E_ALLOW_DATA_CREATION=true và SMTP chạy)', () => {
  test.skip(!ENV.allowDataCreation, 'Đặt E2E_ALLOW_DATA_CREATION=true để chạy các case tạo dữ liệu thật');

  for (const c of FULL_NAME_CASES.filter((x) => x.valid)) {
    test(`TC_AUTH_013 Họ tên ${c.title} → đăng ký thành công`, async ({ registerPage, page }) => {
      await registerPage.goto();
      await registerPage.register({ ...VALID, fullName: c.value, email: uniqueEmail('bva_name') });
      await expect(page).toHaveURL(/\/verify-otp$/);
    });
  }

  for (const c of REGISTER_PASSWORD_CASES.filter((x) => x.valid)) {
    test(`TC_AUTH_014 Mật khẩu ${c.title} → đăng ký thành công`, async ({ registerPage, page }) => {
      await registerPage.goto();
      await registerPage.register({ fullName: VALID.fullName, email: uniqueEmail('bva_pw'), password: c.value });
      await expect(page).toHaveURL(/\/verify-otp$/);
    });
  }

  test('TC_AUTH_012c đăng ký lại Email chưa xác thực OTP → 409 yêu cầu dùng "Gửi lại OTP"', async ({ registerPage }) => {
    const email = uniqueEmail('dup_unverified');
    await registerPage.goto();
    await registerPage.register({ ...VALID, email });
    await registerPage.page.waitForURL(/\/verify-otp$/);

    await registerPage.goto();
    await registerPage.register({ ...VALID, email });
    await registerPage.expectError('chưa xác thực');
  });
});
