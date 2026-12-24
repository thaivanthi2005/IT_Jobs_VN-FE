/**
 * Hằng số hiển thị phía FE cho ví credit nhà tuyển dụng.
 * Giá trị thật luôn do BE quyết định (config/credits.js); đây chỉ là nhãn UI.
 */

export const CREDIT_VALUE_VND = 1000;

export type BoostPackageId = "daily" | "prepaid7" | "prepaid30";

export const BOOST_OPTIONS: Array<{
  id: BoostPackageId;
  label: string;
  days: number;
  credits: number;
  daily: boolean;
  hint: string;
}> = [
  {
    id: "daily",
    label: "Theo ngày",
    days: 1,
    credits: 15,
    daily: true,
    hint: "15 credit/ngày, tự động trừ mỗi ngày. Gỡ lúc nào dừng trừ lúc đó, không hoàn.",
  },
  {
    id: "prepaid7",
    label: "7 ngày",
    days: 7,
    credits: 79,
    daily: false,
    hint: "Trả trước 79 credit. Gỡ giữa kỳ hoàn 50% giá trị những ngày chưa dùng.",
  },
  {
    id: "prepaid30",
    label: "30 ngày",
    days: 30,
    credits: 249,
    daily: false,
    hint: "Trả trước 249 credit. Gỡ giữa kỳ hoàn 50% giá trị những ngày chưa dùng.",
  },
];

export const POSTING_OPTIONS = [
  { days: 30, credits: 49 },
  { days: 60, credits: 79 },
] as const;

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  topup: "Nạp credit (VNPay)",
  job_post: "Đăng tin tuyển dụng",
  job_post_refund: "Hoàn credit đăng tin",
  boost_daily: "Đẩy TOP theo ngày",
  boost_prepaid: "Đẩy TOP trả trước",
  boost_refund: "Hoàn credit đẩy TOP",
  admin_refund: "Cộng credit thủ công",
};

export const TOPUP_ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  failed: "Thất bại",
  cancelled: "Đã hủy",
};

export const TOPUP_ORDER_STATUS_BADGES: Record<string, string> = {
  pending: "badge-warning",
  paid: "badge-success",
  failed: "badge-danger",
  cancelled: "badge-neutral",
};

export const TOPUP_FAILURE_REASONS: Record<string, string> = {
  invalid_signature: "Chữ ký thanh toán VNPay không hợp lệ!",
  order_not_found: "Không tìm thấy đơn nạp credit!",
  invalid_amount: "Số tiền thanh toán không khớp với đơn hàng!",
  payment_failed: "Giao dịch VNPay không thành công hoặc đã bị huỷ!",
  server_error: "Có lỗi khi xử lý thanh toán, vui lòng kiểm tra lại lịch sử giao dịch!",
};
