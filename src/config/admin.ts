/**
 * Hằng số hiển thị phía FE cho khu vực quản trị.
 * Quyền thật luôn do BE kiểm tra (`requirePermission`); đây chỉ dùng để ẩn/hiện
 * menu và nút thao tác cho phù hợp với role của quản trị viên.
 */

export const ADMIN_PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard:view",
  ACCOUNTS_READ: "accounts:read",
  ACCOUNTS_MANAGE: "accounts:manage",
  JOBS_READ: "jobs:read",
  JOBS_MODERATE: "jobs:moderate",
  ORDERS_READ: "orders:read",
  ORDERS_RECONCILE: "orders:reconcile",
  CREDITS_READ: "credits:read",
  CREDITS_REFUND: "credits:refund",
  AUDIT_READ: "audit:read",
} as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[keyof typeof ADMIN_PERMISSIONS];

export const ADMIN_ROLE_LABELS: Record<string, string> = {
  super_admin: "Quản trị tối cao",
  admin: "Quản trị viên",
  moderator: "Kiểm duyệt viên",
  accountant: "Kế toán",
};

export const ADMIN_JOB_STATUS_LABELS: Record<string, string> = {
  active: "Đang hiển thị",
  expired: "Hết hạn",
  removed: "Đã gỡ",
};

export const ADMIN_JOB_STATUS_BADGES: Record<string, string> = {
  active: "badge-success",
  expired: "badge-neutral",
  removed: "badge-danger",
};

export const ADMIN_REMOVED_BY_LABELS: Record<string, string> = {
  company: "Nhà tuyển dụng tự gỡ",
  admin: "Quản trị viên gỡ",
};

export const ADMIN_BOOST_MODE_LABELS: Record<string, string> = {
  none: "Không đẩy TOP",
  daily: "Đẩy TOP theo ngày",
  prepaid: "Đẩy TOP trả trước",
};

export const ADMIN_RECONCILE_STATUS_LABELS: Record<string, string> = {
  unchecked: "Chưa đối soát",
  matched: "Khớp VNPay",
  pending: "VNPay đang xử lý",
  failed: "Thất bại",
  amount_mismatch: "Lệch số tiền",
  not_found: "Không tìm thấy giao dịch",
  query_error: "Lỗi truy vấn VNPay",
};

export const ADMIN_RECONCILE_STATUS_BADGES: Record<string, string> = {
  unchecked: "badge-neutral",
  matched: "badge-success",
  pending: "badge-warning",
  failed: "badge-danger",
  amount_mismatch: "badge-danger",
  not_found: "badge-neutral",
  query_error: "badge-warning",
};

export const ADMIN_AUDIT_ACTION_LABELS: Record<string, string> = {
  "user.lock": "Khoá ứng viên",
  "user.unlock": "Mở khoá ứng viên",
  "company.lock": "Khoá nhà tuyển dụng",
  "company.unlock": "Mở khoá nhà tuyển dụng",
  "job.remove": "Gỡ tin tuyển dụng",
  "job.restore": "Khôi phục tin tuyển dụng",
  "order.reconcile": "Đối soát đơn nạp",
  "order.reconcile_pending": "Đối soát hàng loạt đơn nạp",
  "credits.refund": "Cộng credit thủ công",
};

export const ADMIN_AUDIT_TARGET_LABELS: Record<string, string> = {
  user: "Ứng viên",
  company: "Nhà tuyển dụng",
  job: "Tin tuyển dụng",
  topup_order: "Đơn nạp credit",
};

export const getAdminRoleLabel = (role?: string) =>
  ADMIN_ROLE_LABELS[role || ""] || role || "Quản trị viên";
