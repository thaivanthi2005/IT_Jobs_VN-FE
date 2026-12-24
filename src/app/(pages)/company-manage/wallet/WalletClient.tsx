"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Toaster, toast } from "sonner";
import {
  FaArrowDown,
  FaArrowUp,
  FaBell,
  FaBolt,
  FaBriefcase,
  FaCircleCheck,
  FaCreditCard,
  FaEnvelope,
  FaReceipt,
  FaRotate,
  FaWallet,
} from "react-icons/fa6";
import { Pagination } from "@/components/ui/Pagination";
import { API_URL } from "@/config/variable";
import {
  POSTING_OPTIONS,
  TOPUP_FAILURE_REASONS,
  TOPUP_ORDER_STATUS_BADGES,
  TOPUP_ORDER_STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
} from "@/config/credits";
import { apiFetch } from "@/lib/api-fetch";
import {
  formatCredit,
  formatDateTime,
  formatVnd,
} from "@/lib/format";

type TopupPack = {
  id: string;
  name: string;
  priceVnd: number;
  credits: number;
};

type Transaction = {
  id: string;
  type: string;
  direction: "in" | "out";
  amount: number;
  signedAmount: number;
  balanceAfter: number;
  description: string;
  jobId: string | null;
  createdAt: string;
};

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  jobId: string | null;
  read: boolean;
  createdAt: string;
};

type OrderStatus = "pending" | "paid" | "failed" | "cancelled";
type OrderStatusFilter = "all" | OrderStatus;

type TopupOrder = {
  id: string;
  txnRef: string;
  packId: string;
  packName: string;
  credits: number;
  amountVnd: number;
  status: OrderStatus;
  vnpTransactionNo: string;
  vnpResponseCode: string;
  vnpBankCode: string;
  paidAt: string | null;
  cancelledAt: string | null;
  cancelReason: string;
  expiresAt: string | null;
  reconcileStatus: string;
  lastReconciledAt: string | null;
  createdAt: string;
};

const ORDER_FILTERS: Array<{ value: OrderStatusFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ thanh toán" },
  { value: "paid", label: "Đã thanh toán" },
  { value: "failed", label: "Thất bại" },
  { value: "cancelled", label: "Đã hủy" },
];

export const WalletClient = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resultHandled = useRef(false);

  const [balance, setBalance] = useState<number | null>(null);
  const [packs, setPacks] = useState<TopupPack[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txPage, setTxPage] = useState(1);
  const [txTotalPage, setTxTotalPage] = useState(0);
  const [txTotalRecord, setTxTotalRecord] = useState(0);
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingPack, setPendingPack] = useState<string | null>(null);
  const [markingRead, setMarkingRead] = useState(false);

  /* Đơn nạp credit (lịch sử + đối soát VNPay + gửi lại biên nhận) */
  const [orders, setOrders] = useState<TopupOrder[]>([]);
  const [orderPage, setOrderPage] = useState(1);
  const [orderTotalPage, setOrderTotalPage] = useState(0);
  const [orderTotalRecord, setOrderTotalRecord] = useState(0);
  const [orderStatus, setOrderStatus] = useState<OrderStatusFilter>("all");
  const [orderCounts, setOrderCounts] = useState<Record<string, number>>({});
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  /* Hiển thị kết quả thanh toán VNPay (redirect từ BE về ?topup=success|failed) */
  useEffect(() => {
    if (resultHandled.current) return;
    const status = searchParams.get("topup");
    if (!status) return;
    resultHandled.current = true;

    if (status === "success") {
      const credits = Number(searchParams.get("credits") || 0);
      const already = searchParams.get("already") === "1";
      toast.success(
        already
          ? "Đơn nạp credit này đã được xử lý trước đó."
          : credits > 0
          ? `Nạp thành công ${credits} credit vào ví!`
          : "Nạp credit thành công!"
      );
    } else if (status === "failed") {
      const reason = searchParams.get("reason") || "";
      toast.error(
        TOPUP_FAILURE_REASONS[reason] ||
          "Thanh toán VNPay không thành công. Vui lòng thử lại!"
      );
    }

    // Xoá query để F5 không bắn lại toast.
    router.replace("/company-manage/wallet", { scroll: false });
    reload();
  }, [router, searchParams, reload]);

  /* Tải số dư, bảng giá, thông báo */
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    Promise.all([
      fetch(`${API_URL}/company/wallet`, {
        credentials: "include",
        signal: controller.signal,
      }).then((res) => res.json()),
      fetch(`${API_URL}/company/wallet/notifications`, {
        credentials: "include",
        signal: controller.signal,
      }).then((res) => res.json()),
    ])
      .then(([walletData, notifyData]) => {
        if (walletData?.code === "success") {
          setBalance(Number(walletData.wallet?.balance || 0));
          setPacks(walletData.pricing?.packs || []);
          setUnreadCount(Number(walletData.unreadNotifications || 0));
        }
        if (notifyData?.code === "success") {
          setNotifications(notifyData.notifications || []);
          setUnreadCount(Number(notifyData.unreadCount || 0));
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [reloadKey]);

  /* Tải lịch sử giao dịch */
  useEffect(() => {
    const controller = new AbortController();
    setTxLoading(true);

    fetch(`${API_URL}/company/wallet/transactions?page=${txPage}&limitItems=10`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.code !== "success") return;
        setTransactions(data.transactions || []);
        setTxTotalPage(Number(data.totalPage) || 0);
        setTxTotalRecord(Number(data.totalRecord) || 0);
        if (typeof data.balance === "number") setBalance(data.balance);
      })
      .catch(() => undefined)
      .finally(() => setTxLoading(false));

    return () => controller.abort();
  }, [txPage, reloadKey]);

  /* Tải lịch sử đơn nạp credit */
  useEffect(() => {
    const controller = new AbortController();
    setOrdersLoading(true);

    const params = new URLSearchParams({
      page: `${orderPage}`,
      limitItems: "8",
    });
    if (orderStatus !== "all") params.set("status", orderStatus);

    fetch(`${API_URL}/company/wallet/orders?${params.toString()}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.code !== "success") return;
        setOrders(data.orders || []);
        setOrderTotalPage(Number(data.totalPage) || 0);
        setOrderTotalRecord(Number(data.totalRecord) || 0);
        setOrderCounts(data.statusCounts || {});
        if (typeof data.balance === "number") setBalance(data.balance);
      })
      .catch(() => undefined)
      .finally(() => setOrdersLoading(false));

    return () => controller.abort();
  }, [orderPage, orderStatus, reloadKey]);

  const handleReconcileOrder = async (order: TopupOrder) => {
    if (reconcilingId) return;
    setReconcilingId(order.id);
    try {
      const res = await apiFetch(`${API_URL}/company/wallet/orders/${order.id}/reconcile`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.code === "success") {
        toast.success(data.message || "Đã xác nhận thanh toán với VNPay!");
        if (typeof data.balance === "number") setBalance(data.balance);
        reload();
      } else {
        toast.error(data.message || "Chưa thể xác nhận thanh toán với VNPay!");
        if (data.order?.id) {
          setOrders((prev) =>
            prev.map((item) =>
              item.id === data.order.id ? { ...item, ...data.order } : item
            )
          );
        }
      }
    } catch {
      toast.error("Không kết nối được máy chủ!");
    } finally {
      setReconcilingId(null);
    }
  };

  const handleResendReceipt = async (order: TopupOrder) => {
    if (resendingId) return;
    setResendingId(order.id);
    try {
      const res = await apiFetch(`${API_URL}/company/wallet/orders/${order.id}/receipt`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.code === "success") {
        toast.success(data.message || "Đã gửi lại biên nhận nạp credit!");
      } else {
        toast.error(data.message || "Không thể gửi email biên nhận!");
      }
    } catch {
      toast.error("Không kết nối được máy chủ!");
    } finally {
      setResendingId(null);
    }
  };

  const handleTopup = async (pack: TopupPack) => {
    if (pendingPack) return;
    setPendingPack(pack.id);
    try {
      const res = await apiFetch(`${API_URL}/company/wallet/topup`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId: pack.id }),
      });
      const data = await res.json();
      if (data.code === "error" || !data.paymentUrl) {
        toast.error(data.message || "Không thể tạo đơn nạp credit!");
        setPendingPack(null);
        return;
      }
      // Chuyển hướng sang cổng VNPay; VNPay sẽ quay lại trang ví này.
      window.location.href = data.paymentUrl;
    } catch {
      toast.error("Không kết nối được máy chủ!");
      setPendingPack(null);
    }
  };

  const handleMarkRead = async () => {
    if (markingRead || unreadCount === 0) return;
    setMarkingRead(true);
    try {
      const res = await apiFetch(`${API_URL}/company/wallet/notifications/read-all`, {
        method: "PATCH",
        credentials: "include",
      });
      const data = await res.json();
      if (data.code === "error") {
        toast.error(data.message || "Không thể cập nhật thông báo!");
        return;
      }
      setUnreadCount(0);
      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    } catch {
      toast.error("Không kết nối được máy chủ!");
    } finally {
      setMarkingRead(false);
    }
  };

  return (
    <>
      <Toaster richColors position="top-right" />

      <div className="space-y-6">
        {/* ===== Số dư ===== */}
        <section className="surface overflow-hidden">
          <div className="flex flex-col gap-4 bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-white/75">
                <FaWallet aria-hidden="true" />
                Số dư ví credit
              </p>
              <p className="mt-1.5 font-display text-3xl font-extrabold">
                {loading && balance === null ? "…" : formatCredit(balance ?? 0)}
              </p>
              <p className="mt-1 text-[12px] text-white/75">
                Quy đổi: {formatVnd((balance ?? 0) * 1000)} · 1 credit = 1.000đ
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/company-manage/job/create"
                className="btn bg-white/15 px-4 py-2.5 text-white hover:bg-white/25"
              >
                <FaBriefcase className="text-[11px]" aria-hidden="true" />
                Đăng tin mới
              </Link>
              <Link
                href="/company-manage/job/list"
                className="btn bg-white/15 px-4 py-2.5 text-white hover:bg-white/25"
              >
                <FaBolt className="text-[11px]" aria-hidden="true" />
                Đẩy tin lên TOP
              </Link>
            </div>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-3">
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Đăng tin
              </p>
              <p className="mt-1 text-[13px] font-bold text-ink-900 dark:text-white">
                {POSTING_OPTIONS.map((o) => `${o.days} ngày = ${o.credits} credit`).join(" · ")}
              </p>
              <p className="mt-0.5 text-[11.5px] text-ink-500 dark:text-ink-400">
                Không hoàn credit đăng tin khi gỡ tin.
              </p>
            </div>
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Đẩy TOP theo ngày
              </p>
              <p className="mt-1 text-[13px] font-bold text-ink-900 dark:text-white">
                15 credit/ngày
              </p>
              <p className="mt-0.5 text-[11.5px] text-ink-500 dark:text-ink-400">
                Trừ mỗi ngày, gỡ là dừng ngay, không hoàn.
              </p>
            </div>
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Đẩy TOP trả trước
              </p>
              <p className="mt-1 text-[13px] font-bold text-ink-900 dark:text-white">
                7 ngày = 79 credit · 30 ngày = 249 credit
              </p>
              <p className="mt-0.5 text-[11.5px] text-ink-500 dark:text-ink-400">
                Gỡ giữa kỳ hoàn 50% giá trị ngày chưa dùng vào ví.
              </p>
            </div>
          </div>
        </section>

        {/* ===== Nạp credit ===== */}
        <section className="surface p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300">
              <FaCreditCard aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
                Nạp credit qua VNPay
              </h2>
              <p className="mt-0.5 text-[12.5px] text-ink-500 dark:text-ink-400">
                Thanh toán an toàn qua cổng VNPay (ATM, Visa/Mastercard, QR). Credit được cộng
                vào ví ngay sau khi thanh toán thành công.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(packs.length > 0
              ? packs
              : [
                  { id: "pack_99", name: "Gói Khởi Đầu", priceVnd: 99000, credits: 100 },
                  { id: "pack_199", name: "Gói Chuyên Nghiệp", priceVnd: 199000, credits: 220 },
                  { id: "pack_499", name: "Gói Tăng Tốc", priceVnd: 499000, credits: 580 },
                  { id: "pack_999", name: "Gói Doanh Nghiệp", priceVnd: 999000, credits: 1250 },
                ]
            ).map((pack) => {
              const pending = pendingPack === pack.id;
              return (
                <div
                  key={pack.id}
                  className="flex flex-col rounded-2xl border border-ink-200 p-4 transition-colors hover:border-brand-300 dark:border-ink-700 dark:hover:border-brand-600"
                >
                  <p className="text-[12px] font-semibold text-ink-500 dark:text-ink-400">
                    {pack.name}
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold text-brand-700 dark:text-brand-300">
                    {formatCredit(pack.credits)}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-500 dark:text-ink-400">
                    {formatVnd(pack.priceVnd)}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleTopup(pack)}
                    disabled={pendingPack !== null}
                    className="btn-primary btn-sm mt-4 w-full disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {pending ? "Đang chuyển tới VNPay…" : "Nạp qua VNPay"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* ===== Lịch sử đơn nạp credit ===== */}
        <section className="surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 font-display text-[15px] font-bold text-ink-900 dark:text-white">
              <FaCreditCard className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Lịch sử đơn nạp credit
            </h2>
            <span className="text-[12px] text-ink-500 dark:text-ink-400">
              {orderTotalRecord} đơn
              {Number(orderCounts.paid || 0) > 0 && (
                <>
                  {" "}· Đã thanh toán: {Number(orderCounts.paid || 0)} đơn
                </>
              )}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {ORDER_FILTERS.map((item) => {
              const active = orderStatus === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setOrderStatus(item.value);
                    setOrderPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    active
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-ink-200 text-ink-600 hover:border-brand-300 dark:border-ink-700 dark:text-ink-300 dark:hover:border-brand-600"
                  }`}
                >
                  {item.label}
                  <span
                    className={`rounded-full px-1.5 text-[10.5px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
                    }`}
                  >
                    {Number(orderCounts[item.value] || 0)}
                  </span>
                </button>
              );
            })}
          </div>

          {ordersLoading && orders.length === 0 ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-20 animate-pulse rounded-xl bg-ink-100 dark:bg-ink-800" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-ink-200 px-4 py-8 text-center text-[13px] text-ink-500 dark:border-ink-700 dark:text-ink-400">
              {orderStatus === "all"
                ? "Chưa có đơn nạp credit nào. Chọn gói ở trên để nạp qua VNPay."
                : "Không có đơn nạp nào ở trạng thái này."}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="rounded-xl border border-ink-200 p-4 dark:border-ink-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-bold text-ink-900 dark:text-white">
                          {order.packName || order.packId}
                        </p>
                        <span
                          className={
                            TOPUP_ORDER_STATUS_BADGES[order.status] || "badge-neutral"
                          }
                        >
                          {TOPUP_ORDER_STATUS_LABELS[order.status] || order.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-ink-500 dark:text-ink-400">
                        +{formatCredit(order.credits)} · {formatVnd(order.amountVnd)} · Tạo lúc{" "}
                        {formatDateTime(order.createdAt)}
                      </p>

                      {order.status === "paid" && (
                        <p className="mt-1 break-words text-[11.5px] text-ink-400">
                          Đã thanh toán lúc {formatDateTime(order.paidAt)}
                          {order.vnpTransactionNo
                            ? ` · Mã GD VNPay: ${order.vnpTransactionNo}`
                            : ""}
                          {order.vnpBankCode ? ` · Ngân hàng: ${order.vnpBankCode}` : ""}
                        </p>
                      )}
                      {order.status === "pending" && (
                        <p className="mt-1 text-[11.5px] text-ink-400">
                          {order.expiresAt
                            ? `Vui lòng hoàn tất thanh toán trước ${formatDateTime(order.expiresAt)}. `
                            : ""}
                          Đơn quá hạn sẽ tự động hủy. Nếu đã thanh toán, hãy bấm &quot;Kiểm tra thanh toán&quot;.
                        </p>
                      )}
                      {order.status === "failed" && (
                        <p className="mt-1 text-[11.5px] text-danger-600 dark:text-danger-400">
                          Giao dịch VNPay không thành công
                          {order.vnpResponseCode ? ` (mã ${order.vnpResponseCode})` : ""}. Bạn có
                          thể tạo đơn nạp mới.
                        </p>
                      )}
                      {order.status === "cancelled" && (
                        <p className="mt-1 text-[11.5px] text-ink-400">
                          Đơn đã bị hủy{order.cancelledAt ? ` lúc ${formatDateTime(order.cancelledAt)}` : ""} do
                          quá hạn thanh toán. Nếu bạn đã thanh toán, hãy bấm &quot;Kiểm tra thanh
                          toán&quot; để được cộng credit.
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {order.status !== "paid" && (
                        <button
                          type="button"
                          onClick={() => handleReconcileOrder(order)}
                          disabled={reconcilingId !== null}
                          className="btn-outline btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <FaRotate
                            className={`text-[11px] ${
                              reconcilingId === order.id ? "animate-spin" : ""
                            }`}
                            aria-hidden="true"
                          />
                          {reconcilingId === order.id
                            ? "Đang kiểm tra…"
                            : "Kiểm tra thanh toán"}
                        </button>
                      )}
                      {order.status === "paid" && (
                        <button
                          type="button"
                          onClick={() => handleResendReceipt(order)}
                          disabled={resendingId !== null}
                          className="btn-outline btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <FaEnvelope className="text-[11px]" aria-hidden="true" />
                          {resendingId === order.id ? "Đang gửi…" : "Gửi lại biên nhận"}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Pagination
            page={orderPage}
            totalPage={orderTotalPage}
            onChange={setOrderPage}
            className="mt-6"
          />
        </section>

        {/* ===== Thông báo ===== */}
        {notifications.length > 0 && (
          <section className="surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="inline-flex items-center gap-2 font-display text-[15px] font-bold text-ink-900 dark:text-white">
                <FaBell className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
                Thông báo
                {unreadCount > 0 && (
                  <span className="badge-danger">{unreadCount} mới</span>
                )}
              </h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkRead}
                  disabled={markingRead}
                  className="btn-outline btn-sm disabled:opacity-60"
                >
                  <FaCircleCheck className="text-[11px]" aria-hidden="true" />
                  Đánh dấu đã đọc
                </button>
              )}
            </div>

            <ul className="mt-4 space-y-2.5">
              {notifications.slice(0, 8).map((item) => (
                <li
                  key={item.id}
                  className={`rounded-xl border px-4 py-3 ${
                    item.read
                      ? "border-ink-200 dark:border-ink-700"
                      : "border-brand-200 bg-brand-50/50 dark:border-brand-700 dark:bg-brand-900/20"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-[13px] font-bold text-ink-900 dark:text-white">
                      {item.title}
                    </p>
                    <span className="text-[11px] text-ink-400">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink-600 dark:text-ink-300">
                    {item.message}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ===== Lịch sử giao dịch ===== */}
        <section className="surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 font-display text-[15px] font-bold text-ink-900 dark:text-white">
              <FaReceipt className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Lịch sử giao dịch credit
            </h2>
            <span className="text-[12px] text-ink-500 dark:text-ink-400">
              {txTotalRecord} giao dịch
            </span>
          </div>

          {txLoading && transactions.length === 0 ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-xl bg-ink-100 dark:bg-ink-800" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-ink-200 px-4 py-8 text-center text-[13px] text-ink-500 dark:border-ink-700 dark:text-ink-400">
              Chưa có giao dịch credit nào. Nạp credit để bắt đầu đăng tin và đẩy tin lên TOP.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-ink-100 dark:divide-ink-800">
              {transactions.map((item) => {
                const isIn = item.direction === "in";
                return (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <span
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isIn
                          ? "bg-success-50 text-success-600 dark:bg-success-700/20 dark:text-success-400"
                          : "bg-danger-50 text-danger-600 dark:bg-danger-700/20 dark:text-danger-400"
                      }`}
                    >
                      {isIn ? (
                        <FaArrowDown className="text-[11px]" aria-hidden="true" />
                      ) : (
                        <FaArrowUp className="text-[11px]" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-ink-900 dark:text-white">
                        {TRANSACTION_TYPE_LABELS[item.type] || item.type}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 break-words text-[12px] text-ink-500 dark:text-ink-400">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-ink-400">
                        {formatDateTime(item.createdAt)} · Số dư sau giao dịch:{" "}
                        {formatCredit(item.balanceAfter)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[13px] font-extrabold ${
                        isIn
                          ? "text-success-600 dark:text-success-400"
                          : "text-danger-600 dark:text-danger-400"
                      }`}
                    >
                      {isIn ? "+" : "−"}
                      {Number(item.amount || 0).toLocaleString("vi-VN")} credit
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <Pagination page={txPage} totalPage={txTotalPage} onChange={setTxPage} className="mt-6" />
        </section>
      </div>
    </>
  );
};
