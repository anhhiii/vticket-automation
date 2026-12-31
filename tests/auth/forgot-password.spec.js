import { test, expect } from '../../fixtures/base.fixture.js';
import { mockApi, trackRequests } from '../../utils/mockApi.js';
import { uniqueEmail, MESSAGES, RESET_PASSWORD_CASES, OTP_LENGTH_CASES } from '../../utils/testData.js';

const FORGOT_API = '**/auth/forgot-password';
const VERIFY_API = '**/auth/forgot-password/verify-otp';
const RESET_API = '**/auth/reset-password';

/** Đưa trang sang Bước 2 (đã gửi OTP) bằng BE mock. */
async function toStep2(page, forgotPasswordPage, email = 'reset_user@vticket.test') {
  await mockApi(page, FORGOT_API, { status: 200, message: 'Đã gửi mã OTP đến email của bạn' });
  await forgotPasswordPage.goto();
  await forgotPasswordPage.submitEmail(email);
  await expect(forgotPasswordPage.step2Heading).toBeVisible();
}

/** Đưa trang sang Bước 3 (đã xác thực OTP, có resetToken). */
async function toStep3(page, forgotPasswordPage) {
  await toStep2(page, forgotPasswordPage);
  await mockApi(page, VERIFY_API, { status: 200, data: { email: 'x@x.test', resetToken: 'mock-reset-token' } });
  await forgotPasswordPage.submitOtp('123456');
  await expect(forgotPasswordPage.step3Heading).toBeVisible();
}

test.describe('Quên mật khẩu – Bước 1: nhập Email', () => {
  test('TC_AUTH_020a để trống Email → "Vui lòng nhập địa chỉ email", không gọi API', async ({
    forgotPasswordPage,
    page,
  }) => {
    const calls = trackRequests(page, /\/auth\/forgot-password/);
    await forgotPasswordPage.goto();
    await forgotPasswordPage.sendCodeButton.click();

    await forgotPasswordPage.expectAlert(MESSAGES.fpEmailRequired);
    expect(calls.count()).toBe(0);
  });

  // EP: định dạng không hợp lệ (FE dùng regex ^[^\s@]+@[^\s@]+\.[^\s@]+$)
  const BAD_EMAILS = [
    { title: 'không có "@"', value: 'abc-khong-hop-le' },
    { title: 'thiếu domain sau "@"', value: 'abc@' },
    { title: 'thiếu dấu "." trong domain', value: 'abc@vticket' },
    { title: 'domain kết thúc bằng "." (thiếu TLD)', value: 'abc@vticket.' },
  ];
  for (const { title, value } of BAD_EMAILS) {
    test(`TC_AUTH_020b Email ${title} → "Địa chỉ email không đúng định dạng", không gọi API`, async ({
      forgotPasswordPage,
      page,
    }) => {
      const calls = trackRequests(page, /\/auth\/forgot-password/);
      await forgotPasswordPage.goto();
      // type=email + noValidate → FE tự validate; dùng fill để bỏ qua sanitize của trình duyệt
      await forgotPasswordPage.emailInput.fill(value);
      await forgotPasswordPage.sendCodeButton.click();

      await forgotPasswordPage.expectAlert(MESSAGES.fpEmailBadFormat);
      expect(calls.count()).toBe(0);
      await expect(forgotPasswordPage.step1Heading).toBeVisible();
    });
  }

  test('TC_AUTH_020c Email hợp lệ ở biên ngắn nhất "a@b.c" → được gửi lên BE (BVA)', async ({
    forgotPasswordPage,
    page,
  }) => {
    const calls = [];
    await mockApi(page, FORGOT_API, { status: 200, calls });
    await forgotPasswordPage.goto();
    await forgotPasswordPage.submitEmail('a@b.c');

    await expect(forgotPasswordPage.step2Heading).toBeVisible();
    expect(calls).toEqual([{ email: 'a@b.c' }]);
  });

  test('TC_AUTH_021 Email chưa đăng ký → BE thật trả 404, ở lại Bước 1', async ({ forgotPasswordPage }) => {
    await forgotPasswordPage.goto();
    await forgotPasswordPage.submitEmail(uniqueEmail('khongtontai'));

    await forgotPasswordPage.expectAlert(MESSAGES.fpEmailNotFound);
    await expect(forgotPasswordPage.step1Heading).toBeVisible();
  });

  test('TC_AUTH_020d BE giới hạn gửi OTP (mock 429) hiển thị thông báo của BE', async ({ forgotPasswordPage, page }) => {
    await mockApi(page, FORGOT_API, {
      status: 429,
      message: 'Bạn yêu cầu gửi mã xác thực quá nhiều lần. Vui lòng thử lại sau 15 phút.',
    });
    await forgotPasswordPage.goto();
    await forgotPasswordPage.submitEmail('a@vticket.test');
    await forgotPasswordPage.expectAlert('quá nhiều lần');
    await expect(forgotPasswordPage.step1Heading).toBeVisible();
  });
});

test.describe('Quên mật khẩu – Bước 2: nhập OTP', () => {
  test('TC_AUTH_022a gửi Email thành công → sang Bước 2, hiện Email đích, nút gửi lại đang đếm ngược', async ({
    forgotPasswordPage,
    page,
  }) => {
    await toStep2(page, forgotPasswordPage, 'reset_user@vticket.test');

    await expect(page.getByText('reset_user@vticket.test')).toBeVisible();
    await expect(forgotPasswordPage.resendButton).toHaveText(/Gửi lại sau \d+s/);
    await expect(forgotPasswordPage.resendButton).toBeDisabled();
    await forgotPasswordPage.expectAlert(MESSAGES.fpOtpSent);
  });

  test('TC_AUTH_022b "Đổi email" quay lại Bước 1', async ({ forgotPasswordPage, page }) => {
    await toStep2(page, forgotPasswordPage);
    await forgotPasswordPage.changeEmailButton.click();
    await expect(forgotPasswordPage.step1Heading).toBeVisible();
  });

  // BVA độ dài OTP
  for (const c of OTP_LENGTH_CASES) {
    test(`TC_AUTH_023a OTP ${c.title} → ${c.accepted ? 'chuyển sang Bước 3' : 'bị chặn ở FE'}`, async ({
      forgotPasswordPage,
      page,
    }) => {
      await toStep2(page, forgotPasswordPage);
      const calls = [];
      await mockApi(page, VERIFY_API, { status: 200, data: { resetToken: 'tok' }, calls });

      await forgotPasswordPage.submitOtp(c.value);

      if (c.accepted) {
        await expect(forgotPasswordPage.step3Heading).toBeVisible();
        expect(calls).toHaveLength(1);
      } else {
        await forgotPasswordPage.expectAlert(MESSAGES.fpOtp6Digits);
        expect(calls).toHaveLength(0);
        await expect(forgotPasswordPage.step2Heading).toBeVisible();
      }
    });
  }

  test('TC_AUTH_023b OTP sai/hết hạn (mock 400) → hiện lỗi BE, ở lại Bước 2', async ({ forgotPasswordPage, page }) => {
    await toStep2(page, forgotPasswordPage);
    await mockApi(page, VERIFY_API, { status: 400, message: MESSAGES.otpInvalid });

    await forgotPasswordPage.submitOtp('000000');
    await forgotPasswordPage.expectAlert(MESSAGES.otpInvalid);
    await expect(forgotPasswordPage.step2Heading).toBeVisible();
  });

  test('TC_AUTH_023c nút "Gửi lại OTP" chỉ bật sau 60 giây và gửi lại thành công', async ({
    forgotPasswordPage,
    page,
  }) => {
    await page.clock.install();
    await mockApi(page, FORGOT_API, { status: 200 });
    await forgotPasswordPage.goto();
    await forgotPasswordPage.submitEmail('reset_user@vticket.test');
    await expect(forgotPasswordPage.step2Heading).toBeVisible();

    await expect(forgotPasswordPage.resendButton).toBeDisabled();

    // Đếm ngược dùng setTimeout nối tiếp theo từng lần render → tua từng giây để React kịp cập nhật
    const tick = async (seconds) => {
      for (let i = 0; i < seconds; i += 1) await page.clock.runFor(1000);
    };
    await tick(59); // biên dưới: còn 1s → vẫn khoá
    await expect(forgotPasswordPage.resendButton).toBeDisabled();

    await tick(2); // vượt 60s → mở khoá
    await expect(forgotPasswordPage.resendButton).toHaveText('Gửi lại OTP');
    await expect(forgotPasswordPage.resendButton).toBeEnabled();

    const calls = [];
    await mockApi(page, FORGOT_API, { status: 200, calls });
    await forgotPasswordPage.resendButton.click();
    await forgotPasswordPage.expectAlert('Đã gửi lại mã OTP mới');
    expect(calls).toHaveLength(1);
    await expect(forgotPasswordPage.resendButton).toBeDisabled(); // đếm ngược lại từ đầu
  });
});

test.describe('Quên mật khẩu – Bước 3: đặt mật khẩu mới (EP + BVA)', () => {
  for (const c of RESET_PASSWORD_CASES) {
    test(`TC_AUTH_023d mật khẩu mới ${c.title} → ${c.error ? 'báo lỗi' : 'chấp nhận'}`, async ({
      forgotPasswordPage,
      page,
    }) => {
      await toStep3(page, forgotPasswordPage);
      const calls = [];
      await mockApi(page, RESET_API, { status: 200, calls });

      await forgotPasswordPage.submitNewPassword(c.value);

      if (c.error) {
        await forgotPasswordPage.expectAlert(c.error);
        expect(calls).toHaveLength(0);
      } else {
        await forgotPasswordPage.expectAlert(MESSAGES.fpResetOk);
        expect(calls).toHaveLength(1);
        expect(calls[0]).toMatchObject({ resetToken: 'mock-reset-token', password: c.value, confirmPassword: c.value });
      }
    });
  }

  test('TC_AUTH_023e Xác nhận mật khẩu khác (lệch 1 ký tự) → "Xác nhận mật khẩu không khớp"', async ({
    forgotPasswordPage,
    page,
  }) => {
    await toStep3(page, forgotPasswordPage);
    const calls = trackRequests(page, /\/auth\/reset-password/);

    await forgotPasswordPage.submitNewPassword('NewPass@2026', 'NewPass@2027');
    await forgotPasswordPage.expectAlert(MESSAGES.fpPwMismatch);
    expect(calls.count()).toBe(0);
  });

  test('TC_AUTH_022c đặt lại thành công → thông báo và tự chuyển về trang Đăng nhập', async ({
    forgotPasswordPage,
    page,
  }) => {
    await toStep3(page, forgotPasswordPage);
    await mockApi(page, RESET_API, { status: 200, message: 'Đặt lại mật khẩu thành công' });

    await forgotPasswordPage.submitNewPassword('NewPass@2026');
    await forgotPasswordPage.expectAlert(MESSAGES.fpResetOk);
    await expect(page).toHaveURL(/\/login$/, { timeout: 5000 });
  });

  test('TC_AUTH_023f resetToken hết hạn (mock 401) → hiện lỗi BE, ở lại Bước 3', async ({ forgotPasswordPage, page }) => {
    await toStep3(page, forgotPasswordPage);
    await mockApi(page, RESET_API, {
      status: 401,
      message: 'Phiên đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng thực hiện lại',
    });

    await forgotPasswordPage.submitNewPassword('NewPass@2026');
    await forgotPasswordPage.expectAlert('Phiên đặt lại mật khẩu đã hết hạn');
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test('TC_AUTH_023g nút hiện/ẩn mật khẩu hoạt động ở ô Mật khẩu mới', async ({ forgotPasswordPage, page }) => {
    await toStep3(page, forgotPasswordPage);
    await forgotPasswordPage.newPasswordInput.fill('Abc@12345');
    await expect(forgotPasswordPage.newPasswordInput).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Hiện mật khẩu', exact: true }).click();
    await expect(forgotPasswordPage.newPasswordInput).toHaveAttribute('type', 'text');
  });
});
