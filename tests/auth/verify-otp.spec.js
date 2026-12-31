import { test, expect } from '../../fixtures/base.fixture.js';
import { mockApi, trackRequests } from '../../utils/mockApi.js';
import { uniqueEmail, MESSAGES, OTP_LENGTH_CASES } from '../../utils/testData.js';

const VERIFY_API = '**/auth/verify-otp';
const RESEND_API = '**/auth/resend-otp';

/** Đi tới trang Xác thực OTP đúng như người dùng: đăng ký (BE mock) → được chuyển sang /verify-otp kèm email. */
async function gotoVerifyOtpWithEmail(page, registerPage, email = uniqueEmail('otp')) {
  await mockApi(page, '**/auth/register', { status: 201 });
  await registerPage.goto();
  await registerPage.register({ fullName: 'Nguyễn Văn Test', email, password: 'Test@12345' });
  await page.waitForURL(/\/verify-otp$/);
  return email;
}

test.describe('Xác thực OTP – kiểm tra phía FE', () => {
  test('TC_AUTH_019 vào thẳng trang OTP không qua đăng ký (thiếu email) → báo lỗi, không gọi API', async ({
    verifyOtpPage,
    page,
  }) => {
    const calls = trackRequests(page, /\/auth\/verify-otp/);
    await verifyOtpPage.goto();
    await verifyOtpPage.otp.type('123456');
    await verifyOtpPage.submitButton.click();

    await verifyOtpPage.expectAlert(MESSAGES.otpNeedsEmail);
    expect(calls.count()).toBe(0);
  });

  test('TC_AUTH_019b thiếu email thì nút "Gửi lại" cũng báo lỗi, không gọi API', async ({ verifyOtpPage, page }) => {
    const calls = trackRequests(page, /\/auth\/resend-otp/);
    await verifyOtpPage.goto();
    await verifyOtpPage.resendButton.click();

    await verifyOtpPage.expectAlert(MESSAGES.otpNeedsEmail);
    expect(calls.count()).toBe(0);
  });

  // BVA độ dài OTP: 0 / 5 / 6 chữ số
  for (const c of OTP_LENGTH_CASES) {
    test(`TC_AUTH_017 OTP ${c.title} → ${c.accepted ? 'được gửi lên BE' : 'bị chặn ở FE'}`, async ({
      verifyOtpPage,
      registerPage,
      page,
    }) => {
      await gotoVerifyOtpWithEmail(page, registerPage);
      const calls = [];
      await mockApi(page, VERIFY_API, { status: 200, message: 'OK', calls });

      await verifyOtpPage.otp.type(c.value);
      await verifyOtpPage.submitButton.click();

      if (c.accepted) {
        await verifyOtpPage.expectAlert(MESSAGES.otpVerified);
        expect(calls).toHaveLength(1);
        expect(calls[0].otp).toBe(c.value);
      } else {
        await verifyOtpPage.expectAlert(MESSAGES.otpNeeds6Digits);
        expect(calls).toHaveLength(0);
      }
    });
  }

  test('TC_AUTH_017b gõ 7 chữ số → ô OTP chỉ nhận 6 (biên trên), gửi đúng 6 số đầu', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    const calls = [];
    await mockApi(page, VERIFY_API, { status: 200, calls });

    await verifyOtpPage.otp.type('1234567');
    expect(await verifyOtpPage.otp.value()).toBe('123456');
    await verifyOtpPage.submitButton.click();

    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0].otp).toBe('123456');
  });

  test('TC_AUTH_017c ký tự chữ bị loại bỏ (ô chỉ nhận chữ số) → OTP không đủ 6 số', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    await verifyOtpPage.otp.type('abcdef');
    expect(await verifyOtpPage.otp.value()).toBe('');

    await verifyOtpPage.submitButton.click();
    await verifyOtpPage.expectAlert(MESSAGES.otpNeeds6Digits);
  });

  test('TC_AUTH_017d dán (paste) chuỗi "12 34-56" → chỉ giữ 6 chữ số "123456"', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    await verifyOtpPage.otp.paste('12 34-56');
    expect(await verifyOtpPage.otp.value()).toBe('123456');
  });
});

test.describe('Xác thực OTP – kết quả từ BE', () => {
  test('TC_AUTH_016 OTP đúng → thông báo thành công và tự chuyển về trang Đăng nhập sau ~2 giây', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    await mockApi(page, VERIFY_API, { status: 200, message: 'OK' });

    await verifyOtpPage.otp.type('123456');
    await verifyOtpPage.submitButton.click();

    await verifyOtpPage.expectAlert(MESSAGES.otpVerified);
    await expect(page).toHaveURL(/\/login$/, { timeout: 5000 });
  });

  test('TC_AUTH_018 OTP sai/không tồn tại → BE thật trả 400 "không hợp lệ hoặc đã hết hạn", ở lại trang', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage); // email ngẫu nhiên, chưa từng có OTP
    await verifyOtpPage.otp.type('000000');
    await verifyOtpPage.submitButton.click();

    await verifyOtpPage.expectAlert(MESSAGES.otpInvalid);
    await expect(page).toHaveURL(/\/verify-otp$/);
  });

  test('TC_AUTH_018b OTP hết hạn (mock 400) hiển thị đúng thông báo của BE', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    await mockApi(page, VERIFY_API, { status: 400, message: 'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới' });

    await verifyOtpPage.otp.type('123456');
    await verifyOtpPage.submitButton.click();
    await verifyOtpPage.expectAlert('Mã OTP đã hết hạn');
  });

  test('TC_AUTH_018c quá số lần nhập sai (mock 400) hiển thị thông báo của BE', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    await mockApi(page, VERIFY_API, { status: 400, message: 'Bạn đã nhập sai OTP quá số lần cho phép' });

    await verifyOtpPage.otp.type('111111');
    await verifyOtpPage.submitButton.click();
    await verifyOtpPage.expectAlert('quá số lần');
  });

  test('TC_AUTH_018d "Gửi lại" → gọi resend-otp với đúng email và báo thành công', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    const email = await gotoVerifyOtpWithEmail(page, registerPage);
    const calls = [];
    await mockApi(page, RESEND_API, { status: 200, calls });

    await verifyOtpPage.resendButton.click();

    await verifyOtpPage.expectAlert(MESSAGES.otpResent);
    expect(calls).toHaveLength(1);
    expect(calls[0].email).toBe(email.toLowerCase());
  });

  test('TC_AUTH_018e bấm "Gửi lại" chỉ gửi lại OTP, không kích hoạt kiểm tra định dạng OTP (không hiện lỗi "6 chữ số")', async ({
    verifyOtpPage,
    registerPage,
    page,
  }) => {
    await gotoVerifyOtpWithEmail(page, registerPage);
    const verifyCalls = [];
    await mockApi(page, VERIFY_API, { status: 200, calls: verifyCalls });
    await mockApi(page, RESEND_API, { status: 200 });

    await verifyOtpPage.resendButton.click();

    await verifyOtpPage.expectAlert(MESSAGES.otpResent);
    await expect(verifyOtpPage.alert.filter({ hasText: MESSAGES.otpNeeds6Digits })).toHaveCount(0);
    expect(verifyCalls).toHaveLength(0);
  });

  test('TC_AUTH_018f "Quay lại đăng nhập" về trang Đăng nhập', async ({ verifyOtpPage, page }) => {
    await verifyOtpPage.goto();
    await verifyOtpPage.backToLoginLink.click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
