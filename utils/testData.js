/**
 * Dữ liệu kiểm thử dùng chung cho Authentication & RBAC.
 * Các bộ giá trị được thiết kế theo Phân vùng tương đương (EP) và Phân tích giá trị biên (BVA).
 */

let counter = 0;

/** Email duy nhất, chưa tồn tại trong DB (mỗi lần gọi một giá trị mới). */
export function uniqueEmail(prefix = 'e2e') {
  counter += 1;
  return `${prefix}_${Date.now()}_${counter}_${Math.floor(Math.random() * 1e6)}@vticket-e2e.test`;
}

/** Chuỗi có độ dài chính xác n ký tự (dùng cho BVA). */
export const ofLength = (n, ch = 'a') => ch.repeat(n);

export const MESSAGES = {
  // Login
  invalidCredentials: 'Email hoặc mật khẩu không chính xác',
  lockedOut: 'Bạn đã nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau 15 phút.',
  banned: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.',
  notActivated:
    'Tài khoản chưa được kích hoạt. Vui lòng xác thực mã OTP trước khi đăng nhập.',
  loginRequired: 'Vui lòng đăng nhập để thực hiện chức năng này',
  tokenInvalid: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
  forbidden: 'Bạn không có quyền truy cập tài nguyên này',
  // Register
  agreeRequired: 'Vui lòng đồng ý với điều khoản sử dụng trước khi tiếp tục.',
  nameTooShort: 'Họ và tên không hợp lệ (tối thiểu 2 ký tự)', // BE (API)
  nameTooShortFE: 'Họ và tên phải có tối thiểu 2 ký tự', // FE chặn trước khi gọi API
  emailBadFormat: 'Địa chỉ email không đúng định dạng',
  // Chính sách mật khẩu (FE utils/passwordValidation.js = BE shared/passwordPolicy.js, mặc định: >= 8, HOA, số, đặc biệt)
  passwordTooShort: 'Mật khẩu phải có tối thiểu 8 ký tự',
  passwordUpper: 'Mật khẩu phải chứa ít nhất 1 chữ cái in hoa (A-Z)',
  passwordDigit: 'Mật khẩu phải chứa ít nhất 1 chữ số (0-9)',
  passwordSpecial: 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...)',
  confirmMismatch: 'Mật khẩu xác nhận không khớp',
  emailTaken: 'Email này đã được sử dụng',
  // OTP
  otpNeedsEmail: 'Email không tồn tại trong hệ thống. Vui lòng thử lại.',
  otpNeeds6Digits: 'Mã OTP phải là mã bao gồm 6 chữ số.',
  otpVerified: 'Xác thực OTP thành công! Bạn có thể đăng nhập ngay bây giờ.',
  otpResent: 'Mã OTP đã được gửi lại. Vui lòng kiểm tra email của bạn.',
  otpInvalid: 'Mã OTP không hợp lệ hoặc đã hết hạn',
  // Forgot password
  fpEmailRequired: 'Vui lòng nhập địa chỉ email',
  fpEmailBadFormat: 'Địa chỉ email không đúng định dạng',
  fpOtpSent: 'Mã OTP đã được gửi đến email của bạn.',
  fpEmailNotFound: 'Email chưa được đăng ký trong hệ thống',
  fpOtp6Digits: 'Vui lòng nhập đủ 6 chữ số OTP',
  fpPwRequired: 'Vui lòng nhập mật khẩu mới',
  fpPwMin8: 'Mật khẩu mới phải có tối thiểu 8 ký tự',
  fpPwUpper: 'Mật khẩu mới phải chứa ít nhất 1 chữ cái in hoa (A-Z)',
  fpPwDigit: 'Mật khẩu mới phải chứa ít nhất 1 chữ số (0-9)',
  fpPwSpecial: 'Mật khẩu mới phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...)',
  fpPwMismatch: 'Xác nhận mật khẩu không khớp',
  fpResetOk: 'Đặt lại mật khẩu thành công! Đang chuyển về trang đăng nhập...',
};

/**
 * BVA / EP – Họ và tên (BE: trim().length >= 2)
 * @type {{ title: string, value: string, valid: boolean }[]}
 */
export const FULL_NAME_CASES = [
  { title: 'rỗng (0 ký tự)', value: '', valid: false },
  { title: '1 ký tự (biên dưới - 1)', value: 'A', valid: false },
  { title: '1 ký tự + khoảng trắng hai đầu (trim)', value: '  A  ', valid: false },
  { title: '2 ký tự (biên dưới)', value: 'An', valid: true },
  { title: '3 ký tự (biên dưới + 1)', value: 'Anh', valid: true },
];

/**
 * BVA / EP – Mật khẩu đăng ký theo chính sách mật khẩu mặc định của hệ thống
 * (minLength 8, bắt buộc chữ HOA, chữ số, ký tự đặc biệt – áp dụng ở cả FE và BE).
 * `error` = thông báo mong đợi (FE và BE dùng cùng câu chữ), null nếu hợp lệ.
 */
export const REGISTER_PASSWORD_CASES = [
  { title: '7 ký tự đủ HOA/số/đặc biệt (biên dưới - 1)', value: 'Abcde@1', valid: false, error: MESSAGES.passwordTooShort },
  { title: '8 ký tự đủ điều kiện (biên dưới)', value: 'Abcdef@1', valid: true, error: null },
  { title: '9 ký tự đủ điều kiện (biên dưới + 1)', value: 'Abcdefg@1', valid: true, error: null },
  { title: '8 ký tự thiếu chữ HOA', value: 'abcdef@1', valid: false, error: MESSAGES.passwordUpper },
  { title: '8 ký tự thiếu chữ số', value: 'Abcdef@@', valid: false, error: MESSAGES.passwordDigit },
  { title: '8 ký tự thiếu ký tự đặc biệt', value: 'Abcdef12', valid: false, error: MESSAGES.passwordSpecial },
];

/**
 * BVA / EP – Mật khẩu mới ở "Quên mật khẩu" (FE: >= 8, có HOA, số, ký tự đặc biệt)
 * `error` = thông báo FE mong đợi, null nếu hợp lệ.
 */
export const RESET_PASSWORD_CASES = [
  { title: 'rỗng', value: '', error: MESSAGES.fpPwRequired },
  { title: '7 ký tự đủ HOA/số/đặc biệt (biên dưới - 1)', value: 'Abcde@1', error: MESSAGES.fpPwMin8 },
  { title: '8 ký tự đủ điều kiện (biên dưới)', value: 'Abcdef@1', error: null },
  { title: '9 ký tự đủ điều kiện (biên dưới + 1)', value: 'Abcdefg@1', error: null },
  { title: '8 ký tự thiếu chữ HOA', value: 'abcdef@1', error: MESSAGES.fpPwUpper },
  { title: '8 ký tự thiếu chữ số', value: 'Abcdef@@', error: MESSAGES.fpPwDigit },
  { title: '8 ký tự thiếu ký tự đặc biệt', value: 'Abcdef12', error: MESSAGES.fpPwSpecial },
  { title: 'ký tự đặc biệt "_" được chấp nhận', value: 'Abcdef_1', error: null },
  { title: 'ký tự đặc biệt "-" được chấp nhận', value: 'Abcdef-1', error: null },
];

/**
 * BVA / EP – OTP (đúng 6 chữ số)
 */
export const OTP_LENGTH_CASES = [
  { title: '0 chữ số', value: '', accepted: false },
  { title: '5 chữ số (biên trên - 1)', value: '12345', accepted: false },
  { title: '6 chữ số (biên)', value: '123456', accepted: true },
];

/** JWT sai chữ ký (đúng cấu trúc, hết hạn năm 2001) – dùng cho test token giả/hết hạn. */
export function forgedExpiredJwt(role = 'ADMIN') {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({ id: '000000000000000000000000', email: 'forged@x.test', role, exp: 1000000000 });
  return `${header}.${payload}.invalidsignature`;
}

/** Token đúng định dạng nhưng sai chữ ký, còn hạn (đổi role để thử leo thang đặc quyền). */
export function forgedValidExpJwt(role = 'ADMIN') {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({
    id: '000000000000000000000000',
    email: 'forged@x.test',
    role,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  return `${header}.${payload}.invalidsignature`;
}
