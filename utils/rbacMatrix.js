/**
 * Ma trận phân quyền (RBAC) rút ra từ FE `routes/index.jsx` (ProtectedRoute) và BE `authorize(...)`.
 * Mỗi mục: đường dẫn + tập vai trò được phép. Vai trò không thuộc tập → FE chuyển /403, BE trả 403.
 * Chưa đăng nhập (guest) → FE chuyển /login, BE trả 401.
 */

export const ROLES = ['USER', 'ORGANIZER', 'ADMIN'];

/** Trang FE được bảo vệ bằng ProtectedRoute */
export const PROTECTED_PAGES = [
  // USER
  { path: '/my-tickets', allowed: ['USER'], name: 'Vé của tôi' },
  { path: '/wallet', allowed: ['USER'], name: 'Ví của tôi' },
  { path: '/profile', allowed: ['USER'], name: 'Hồ sơ cá nhân' },
  { path: '/organizer/register', allowed: ['USER'], name: 'Đăng ký làm Ban tổ chức' },
  // ORGANIZER
  { path: '/organizer/dashboard', allowed: ['ORGANIZER'], name: 'Dashboard Ban tổ chức' },
  { path: '/organizer/events', allowed: ['ORGANIZER'], name: 'Quản lý sự kiện (BTC)' },
  { path: '/organizer/tickets', allowed: ['ORGANIZER'], name: 'Quản lý vé (BTC)' },
  { path: '/organizer/orders', allowed: ['ORGANIZER'], name: 'Quản lý đơn hàng (BTC)' },
  { path: '/organizer/wallet', allowed: ['ORGANIZER'], name: 'Ví & rút tiền (BTC)' },
  { path: '/organizer/seat-maps/new', allowed: ['ORGANIZER'], name: 'Tạo sơ đồ chỗ ngồi' },
  // ADMIN
  { path: '/admin/dashboard', allowed: ['ADMIN'], name: 'Dashboard quản trị' },
  { path: '/admin/users', allowed: ['ADMIN'], name: 'Quản lý người dùng' },
  { path: '/admin/events', allowed: ['ADMIN'], name: 'Quản lý sự kiện (Admin)' },
  { path: '/admin/withdrawals', allowed: ['ADMIN'], name: 'Duyệt rút tiền' },
  { path: '/admin/system', allowed: ['ADMIN'], name: 'Cấu hình hệ thống' },
];

/** Trang công khai: mọi vai trò (kể cả guest) đều xem được, không bị chuyển hướng */
export const PUBLIC_PAGES = [
  { path: '/', name: 'Trang chủ' },
  { path: '/events', name: 'Danh sách sự kiện' },
  { path: '/forum', name: 'Diễn đàn' },
  { path: '/resales', name: 'Sàn vé bán lại' },
  { path: '/privacy-policy', name: 'Chính sách bảo mật' },
];

/** Endpoint BE được bảo vệ (GET, an toàn - không thay đổi dữ liệu) */
export const PROTECTED_ENDPOINTS = [
  { path: '/users/profile', allowed: ['USER', 'ORGANIZER', 'ADMIN'], name: 'Hồ sơ (mọi người dùng đã đăng nhập)' },
  { path: '/notifications', allowed: ['USER', 'ORGANIZER', 'ADMIN'], name: 'Thông báo' },
  { path: '/wallet', allowed: ['USER', 'ORGANIZER', 'ADMIN'], name: 'Ví' },
  { path: '/resales/mine', allowed: ['USER'], name: 'Tin bán vé của tôi (chỉ USER)' },
  { path: '/organizer/dashboard', allowed: ['ORGANIZER'], name: 'Dashboard BTC' },
  { path: '/organizer/events', allowed: ['ORGANIZER'], name: 'Sự kiện của BTC' },
  { path: '/organizer/orders', allowed: ['ORGANIZER'], name: 'Đơn hàng của BTC' },
  { path: '/admin/dashboard', allowed: ['ADMIN'], name: 'Dashboard Admin' },
  { path: '/admin/users', allowed: ['ADMIN'], name: 'Danh sách người dùng (Admin)' },
  { path: '/admin/orders', allowed: ['ADMIN'], name: 'Đơn hàng (Admin)' },
  { path: '/admin/resales', allowed: ['ADMIN'], name: 'Tin bán lại (Admin)' },
];
