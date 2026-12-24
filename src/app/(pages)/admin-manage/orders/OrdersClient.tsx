"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  FaMagnifyingGlass,
  FaRotate,
  FaWallet,
} from "react-icons/fa6";
import { Pagination } from "@/components/ui/Pagination";
import { useAdminSession } from "@/components/admin/AdminSessionProvider";
import {
  AdminBanner,
  AdminDetailRow,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminModal,
} from "@/components/admin/AdminUi";
import {
  ADMIN_PERMISSIONS,
  ADMIN_RECONCILE_STATUS_BADGES,
  ADMIN_RECONCILE_STATUS_LABELS,
} from "@/config/admin";
import {
  TOPUP_ORDER_STATUS_BADGES,
  TOPUP_ORDER_STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
} from "@/config/credits";
import { adminGet, adminSend, endOfDayIso, startOfDayIso } from "@/lib/admin-api";
import { formatCredit, formatDateTime, formatVnd } from "@/lib/format";
import type { AdminOrder } from "@/types/api";

const STATUS_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ thanh toán" },
  { value: "paid", label: "Đã thanh toán" },
  { value: "failed", label: "Thất bại" },
  { value: "cancelled", label: "Đã hủy" },
] as const;

const RECONCILE_FILTERS = [
  "unchecked",
  "matched",
  "pending",
  "failed",
  "amount_mismatch",
  "not_found",
  "query_error",
] as const;

type OrderStatusFilter = (typeof STATUS_FILTERS)[number]["value"];

type OrdersResponse = {
  orders: AdminOrder[];
  statusCounts: Record<string, number>;
  summary: { paidOrders: number; paidAmountVnd: number; paidCredits: number };
  totalRecord: number;
  totalPage: number;
};

type ReconcilePendingSummary = {
  checked: number;
  paid: number;
  credited: number;
  failed: number;
  pending: number;
  flagged: number;
  errors: number;
  results: Array<{
    orderId: string;
    txnRef: string;
    status: string;
    credited: boolean;
    message: string;
  }>;
};

const shortId = (value?: string) =>
  value && value.length > 12 ? `${value.slice(0, 6)}…${value.slice(-6)}` : value || "—";

export const OrdersClient = () => {
  const { can } = useAdminSession();
  const canReconcile = can(ADMIN_PERMISSIONS.ORDERS_RECONCILE);

  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [status, setStatus] = useState<OrderStatusFilter>("all");
  const [reconcileStatus, setReconcileStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState<OrdersResponse["summary"]>({
    paidOrders: 0,
    paidAmountVnd: 0,
    paidCredits: 0,
  });
  const [totalRecord, setTotalRecord] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detail, setDetail] = useState<{ order: AdminOrder; loading: boolean; error: string } | null>(
    null
  );
  const [reconcilingId, setReconcilingId] = useState("");

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkLimit, setBulkLimit] = useState("20");
  const [bulkMinutes, setBulkMinutes] = useState("0");
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<ReconcilePendingSummary | null>(null);
  const [bulkError, setBulkError] = useState("");

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<OrdersResponse>("/admin/orders", {
      page,
      limitItems: 15,
      keyword: appliedKeyword || undefined,
      status,
      reconcileStatus: reconcileStatus === "all" ? undefined : reconcileStatus,
      from: startOfDayIso(appliedFrom),
      to: endOfDayIso(appliedTo),
    })
      .then((data) => {
        if (!active) return;
        if (data.code === "error") {
          setError(data.message || "Không thể tải danh sách đơn nạp!");
          setOrders([]);
          return;
        }
        setOrders(data.orders || []);
        setStatusCounts(data.statusCounts || {});
        setSummary(
          data.summary || { paidOrders: 0, paidAmountVnd: 0, paidCredits: 0 }
        );
        setTotalRecord(Number(data.totalRecord) || 0);
        setTotalPage(Number(data.totalPage) || 0);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Không thể tải danh sách đơn nạp!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedKeyword, appliedFrom, appliedTo, status, reconcileStatus, reloadKey]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedKeyword(keyword.trim());
    setAppliedFrom(from);
    setAppliedTo(to);
  };

  const resetFilters = () => {
    setKeyword("");
    setAppliedKeyword("");
    setFrom("");
    setTo("");
    setAppliedFrom("");
    setAppliedTo("");
    setReconcileStatus("all");
    setStatus("all");
    setPage(1);
  };

  const openDetail = async (order: AdminOrder) => {
    setDetail({ order, loading: true, error: "" });
    try {
      const data = await adminGet<{ order?: AdminOrder }>(`/admin/orders/${order.id}`);
      if (data.code === "error" || !data.order) {
        setDetail((prev) =>
          prev && prev.order.id === order.id
            ? { ...prev, loading: false, error: data.message || "Không thể tải chi tiết đơn nạp!" }
            : prev
        );
        return;
      }
      setDetail((prev) =>
        prev && prev.order.id === order.id
          ? { order: data.order!, loading: false, error: "" }
          : prev
      );
    } catch (err) {
      setDetail((prev) =>
        prev && prev.order.id === order.id
          ? {
              ...prev,
              loading: false,
              error: (err as Error).message || "Không thể tải chi tiết đơn nạp!",
            }
          : prev
      );
    }
  };

  const reconcileOne = async (order: AdminOrder) => {
    if (reconcilingId) return;
    setReconcilingId(order.id);
    try {
      const data = await adminSend<{
        order?: AdminOrder;
        status?: string;
        credited?: boolean;
        alreadyPaid?: boolean;
        balance?: number;
      }>(`/admin/orders/${order.id}/reconcile`, "POST");

      if (data.order) {
        const fresh = data.order;
        setDetail((prev) =>
          prev && prev.order.id === order.id
            ? { order: fresh, loading: false, error: "" }
            : prev
        );
      }

      const freshStatus = data.order?.status;
      if (data.code === "success" || freshStatus === "paid") {
        const extra = data.order
          ? ` Đơn ${data.order.txnRef} đã thanh toán.`
          : "";
        toast.success(data.message || "Đã xác nhận thanh toán với VNPay!", {
          description: extra.trim() || undefined,
        });
      } else {
        toast.error(data.message || "Chưa thể xác nhận thanh toán với VNPay!");
      }
      reload();
    } catch (err) {
      toast.error((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setReconcilingId("");
    }
  };

  const openBulk = () => {
    setBulkLimit("20");
    setBulkMinutes("0");
    setBulkSummary(null);
    setBulkError("");
    setBulkOpen(true);
  };

  const handleBulk = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (bulkSubmitting) return;
    const limit = Number(bulkLimit);
    const minutes = Number(bulkMinutes);
    if (!Number.isFinite(limit) || limit < 1 || limit > 50) {
      setBulkError("Số đơn cần đối soát phải từ 1 đến 50!");
      return;
    }
    if (!Number.isFinite(minutes) || minutes < 0) {
      setBulkError("Thời gian chờ tối thiểu không hợp lệ!");
      return;
    }

    setBulkSubmitting(true);
    setBulkError("");
    setBulkSummary(null);
    try {
      const data = await adminSend<{ summary?: ReconcilePendingSummary }>(
        "/admin/orders/reconcile-pending",
        "POST",
        { limit, olderThanMinutes: minutes }
      );
      if (data.code === "error" || !data.summary) {
        setBulkError(data.message || "Không thể đối soát hàng loạt lúc này!");
        return;
      }
      setBulkSummary(data.summary);
      toast.success(data.message || "Đã đối soát các đơn đang chờ thanh toán!");
      reload();
    } catch (err) {
      setBulkError((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setBulkSubmitting(false);
    }
  };

  const hasFilters =
    Boolean(appliedKeyword) ||
    Boolean(appliedFrom) ||
    Boolean(appliedTo) ||
    reconcileStatus !== "all";

  return (
    <div className="space-y-4">
      {/* ===== Tóm tắt doanh thu đã thanh toán ===== */}
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ink-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
            Đơn đã thanh toán
          </p>
          <p className="mt-1 font-display text-[21px] font-extrabold text-ink-900 dark:text-white">
            {Number(summary.paidOrders || 0).toLocaleString("vi-VN")}
          </p>
        </div>
        <div className="rounded-xl border border-ink-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
            Doanh thu đã thanh toán
          </p>
          <p className="mt-1 font-display text-[21px] font-extrabold text-brand-700 dark:text-brand-300">
            {formatVnd(summary.paidAmountVnd || 0)}
          </p>
        </div>
        <div className="rounded-xl border border-ink-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
            Credit đã bán
          </p>
          <p className="mt-1 font-display text-[21px] font-extrabold text-success-600 dark:text-success-400">
            +{Number(summary.paidCredits || 0).toLocaleString("vi-VN")} credit
          </p>
        </div>
      </section>

      <div className="surface overflow-hidden">
        {/* ===== Tìm kiếm & lọc ===== */}
        <div className="space-y-3 border-b border-ink-100 p-4 dark:border-ink-800">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <form
              onSubmit={handleSearch}
              className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
            >
              <div className="min-w-[200px] flex-1">
                <label htmlFor="order-keyword" className="sr-only">
                  Tìm đơn nạp
                </label>
                <div className="relative">
                  <FaMagnifyingGlass
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="order-keyword"
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="Mã giao dịch, mã VNPay, tên/email công ty…"
                    className="field h-10 pl-9"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="order-from" className="sr-only">
                  Từ ngày
                </label>
                <input
                  id="order-from"
                  type="date"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                  aria-label="Từ ngày"
                  className="field h-10 w-[150px]"
                />
              </div>
              <div>
                <label htmlFor="order-to" className="sr-only">
                  Đến ngày
                </label>
                <input
                  id="order-to"
                  type="date"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                  aria-label="Đến ngày"
                  className="field h-10 w-[150px]"
                />
              </div>
              <button type="submit" className="btn-primary btn-sm h-10">
                Tìm kiếm
              </button>
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="btn-ghost btn-sm h-10">
                  Xoá bộ lọc
                </button>
              )}
            </form>

            <div className="flex flex-wrap gap-2">
              <select
                value={reconcileStatus}
                onChange={(event) => {
                  setReconcileStatus(event.target.value);
                  setPage(1);
                }}
                aria-label="Trạng thái đối soát VNPay"
                className="field-select h-10 w-[190px]"
              >
                <option value="all">Đối soát: tất cả</option>
                {RECONCILE_FILTERS.map((value) => (
                  <option key={value} value={value}>
                    {ADMIN_RECONCILE_STATUS_LABELS[value] || value}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={reload}
                className="btn-outline btn-sm h-10"
                aria-label="Tải lại danh sách"
              >
                <FaRotate className="text-[11px]" aria-hidden="true" />
                Tải lại
              </button>
              {canReconcile && (
                <button type="button" onClick={openBulk} className="btn-primary btn-sm h-10">
                  Đối soát đơn đang chờ
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
          {STATUS_FILTERS.map((item) => {
            const active = status === item.value;
            const count = Number(statusCounts[item.value] || 0);
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setStatus(item.value);
                  setPage(1);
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
                  {count}
                </span>
              </button>
            );
          })}
          <span className="ml-auto text-[12px] text-ink-500 dark:text-ink-400">
            {totalRecord} đơn
          </span>
        </div>

        {loading ? (
          <div className="p-4">
            <AdminLoading />
          </div>
        ) : error ? (
          <div className="p-4">
            <AdminError message={error} />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-4">
            <AdminEmpty>
              {hasFilters || status !== "all"
                ? "Không có đơn nạp nào phù hợp với bộ lọc."
                : "Chưa có đơn nạp credit nào."}
            </AdminEmpty>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50/60 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-ink-800 dark:bg-ink-950/30">
                <tr>
                  <th className="px-4 py-2.5">Đơn nạp</th>
                  <th className="px-4 py-2.5">Nhà tuyển dụng</th>
                  <th className="px-4 py-2.5">Gói</th>
                  <th className="px-4 py-2.5 text-right">Số tiền</th>
                  <th className="px-4 py-2.5">Trạng thái</th>
                  <th className="px-4 py-2.5">Đối soát VNPay</th>
                  <th className="px-4 py-2.5">Tạo lúc</th>
                  <th className="px-4 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-800/30">
                    <td className="px-4 py-3">
                      <p
                        className="font-mono text-[12px] font-semibold text-ink-900 dark:text-white"
                        title={order.txnRef}
                      >
                        {shortId(order.txnRef)}
                      </p>
                      {order.vnpTransactionNo && (
                        <p
                          className="mt-0.5 font-mono text-[11px] text-ink-400"
                          title={order.vnpTransactionNo}
                        >
                          VNPay: {shortId(order.vnpTransactionNo)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[200px] truncate font-bold text-ink-900 dark:text-white">
                        {order.companyName || "(Không tên)"}
                      </p>
                      <p className="max-w-[200px] truncate text-[11.5px] text-ink-400">
                        {order.companyEmail || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-800 dark:text-ink-100">
                        {order.packName || order.packId}
                      </p>
                      <p className="text-[11.5px] text-ink-400">
                        +{Number(order.credits || 0).toLocaleString("vi-VN")} credit
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-brand-700 dark:text-brand-300">
                      {formatVnd(order.amountVnd)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`${
                          TOPUP_ORDER_STATUS_BADGES[order.status] || "badge-neutral"
                        }`}
                      >
                        {TOPUP_ORDER_STATUS_LABELS[order.status] || order.status}
                      </span>
                      {order.status === "cancelled" && order.cancelReason && (
                        <p className="mt-1 max-w-[160px] truncate text-[11px] text-ink-400">
                          {order.cancelReason === "expired" ? "Hết hạn thanh toán" : order.cancelReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`${
                          ADMIN_RECONCILE_STATUS_BADGES[order.reconcileStatus] || "badge-neutral"
                        }`}
                        title={order.reconcileNote || undefined}
                      >
                        {ADMIN_RECONCILE_STATUS_LABELS[order.reconcileStatus] ||
                          order.reconcileStatus ||
                          "Chưa đối soát"}
                      </span>
                      {order.lastReconciledAt && (
                        <p className="mt-1 text-[11px] text-ink-400">
                          {formatDateTime(order.lastReconciledAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-ink-500 dark:text-ink-400">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(order)}
                          className="btn-outline btn-sm"
                        >
                          Chi tiết
                        </button>
                        {canReconcile && (
                          <button
                            type="button"
                            onClick={() => reconcileOne(order)}
                            disabled={reconcilingId === order.id}
                            className="btn-outline btn-sm disabled:opacity-60"
                          >
                            {reconcilingId === order.id ? "Đang đối soát…" : "Đối soát"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination page={page} totalPage={totalPage} onChange={setPage} className="mt-4" />
        </div>
      </div>

      {/* ===== Chi tiết đơn nạp ===== */}
      <AdminModal
        open={Boolean(detail)}
        title="Chi tiết đơn nạp credit"
        onClose={() => setDetail(null)}
        size="lg"
        footer={
          detail && (
            <>
              <button
                type="button"
                onClick={() => setDetail(null)}
                disabled={reconcilingId === detail.order.id}
                className="btn-outline btn-sm"
              >
                Đóng
              </button>
              {canReconcile && (
                <button
                  type="button"
                  onClick={() => reconcileOne(detail.order)}
                  disabled={reconcilingId === detail.order.id}
                  className="btn-primary btn-sm disabled:opacity-60"
                >
                  {reconcilingId === detail.order.id
                    ? "Đang đối soát VNPay…"
                    : "Đối soát với VNPay"}
                </button>
              )}
            </>
          )
        }
      >
        {detail && (
          <div className="space-y-4">
            {detail.loading && (
              <p className="text-[12px] text-ink-400">Đang tải thông tin mới nhất…</p>
            )}
            {detail.error && <AdminError message={detail.error} />}

            <section>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  className={`${
                    TOPUP_ORDER_STATUS_BADGES[detail.order.status] || "badge-neutral"
                  }`}
                >
                  {TOPUP_ORDER_STATUS_LABELS[detail.order.status] || detail.order.status}
                </span>
                <span
                  className={`${
                    ADMIN_RECONCILE_STATUS_BADGES[detail.order.reconcileStatus] || "badge-neutral"
                  }`}
                >
                  {ADMIN_RECONCILE_STATUS_LABELS[detail.order.reconcileStatus] ||
                    detail.order.reconcileStatus}
                </span>
                <span className="text-[12px] text-ink-400">
                  Cập nhật {formatDateTime(detail.order.updatedAt)}
                </span>
              </div>

              <dl>
                <AdminDetailRow label="Mã đơn nạp">
                  <span className="font-mono text-[12px]">{detail.order.id}</span>
                </AdminDetailRow>
                <AdminDetailRow label="Mã giao dịch (txnRef)">
                  <span className="font-mono text-[12px]">{detail.order.txnRef}</span>
                </AdminDetailRow>
                <AdminDetailRow label="Nhà tuyển dụng">
                  {detail.order.companyName || "(Không tên)"}
                  {detail.order.companyEmail ? ` · ${detail.order.companyEmail}` : ""}
                </AdminDetailRow>
                <AdminDetailRow label="Gói nạp">
                  {detail.order.packName || detail.order.packId} · +
                  {Number(detail.order.credits || 0).toLocaleString("vi-VN")} credit
                </AdminDetailRow>
                <AdminDetailRow label="Số tiền">
                  <strong className="text-brand-700 dark:text-brand-300">
                    {formatVnd(detail.order.amountVnd)}
                  </strong>
                </AdminDetailRow>
                <AdminDetailRow label="Ngày tạo">
                  {formatDateTime(detail.order.createdAt)}
                </AdminDetailRow>
                <AdminDetailRow label="Hết hạn thanh toán">
                  {formatDateTime(detail.order.expiresAt)}
                </AdminDetailRow>
                <AdminDetailRow label="Thanh toán lúc">
                  {formatDateTime(detail.order.paidAt)}
                </AdminDetailRow>
                {detail.order.cancelledAt && (
                  <AdminDetailRow label="Hủy lúc">
                    {formatDateTime(detail.order.cancelledAt)}
                    {detail.order.cancelReason
                      ? ` · ${
                          detail.order.cancelReason === "expired"
                            ? "Hết hạn thanh toán"
                            : detail.order.cancelReason
                        }`
                      : ""}
                  </AdminDetailRow>
                )}
              </dl>
            </section>

            <section>
              <h3 className="mb-1 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                Thông tin VNPay & đối soát
              </h3>
              <dl>
                <AdminDetailRow label="Mã giao dịch VNPay">
                  <span className="font-mono text-[12px]">
                    {detail.order.vnpTransactionNo || "—"}
                  </span>
                </AdminDetailRow>
                <AdminDetailRow label="Mã phản hồi">
                  {detail.order.vnpResponseCode || "—"}
                </AdminDetailRow>
                <AdminDetailRow label="Ngân hàng">
                  {detail.order.vnpBankCode || "—"}
                </AdminDetailRow>
                <AdminDetailRow label="Ngày tạo (VNPay)">
                  {detail.order.vnpCreateDate || "—"}
                </AdminDetailRow>
                <AdminDetailRow label="Ngày thanh toán (VNPay)">
                  {detail.order.vnpPayDate || "—"}
                </AdminDetailRow>
                <AdminDetailRow label="Đối soát gần nhất">
                  {formatDateTime(detail.order.lastReconciledAt)}
                </AdminDetailRow>
                <AdminDetailRow label="Ghi chú đối soát">
                  {detail.order.reconcileNote || "—"}
                </AdminDetailRow>
              </dl>
            </section>

            {detail.order.transaction && (
              <section>
                <h3 className="mb-1 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                  Giao dịch credit ghi nhận
                </h3>
                <dl>
                  <AdminDetailRow label="Loại">
                    {TRANSACTION_TYPE_LABELS[detail.order.transaction.type] ||
                      detail.order.transaction.type}
                  </AdminDetailRow>
                  <AdminDetailRow label="Credit">
                    +{Number(detail.order.transaction.amount || 0).toLocaleString("vi-VN")} credit
                  </AdminDetailRow>
                  <AdminDetailRow label="Số dư sau giao dịch">
                    {formatCredit(detail.order.transaction.balanceAfter)}
                  </AdminDetailRow>
                  <AdminDetailRow label="Mô tả">
                    {detail.order.transaction.description || "—"}
                  </AdminDetailRow>
                  <AdminDetailRow label="Thời điểm">
                    {formatDateTime(detail.order.transaction.createdAt)}
                  </AdminDetailRow>
                </dl>
              </section>
            )}

            <AdminBanner tone="brand">
              Đối soát gọi VNPay QueryDR theo mã giao dịch để kiểm tra giao dịch đã thanh toán
              nhưng chưa được ghi nhận (ví dụ IPN/return không về). Nếu VNPay xác nhận đã thanh
              toán đúng số tiền, đơn sẽ được chuyển sang <strong>Đã thanh toán</strong> và credit
              được cộng vào ví (chỉ một lần).
            </AdminBanner>
          </div>
        )}
      </AdminModal>

      {/* ===== Đối soát hàng loạt đơn đang chờ ===== */}
      <AdminModal
        open={bulkOpen}
        title="Đối soát đơn đang chờ thanh toán"
        onClose={() => {
          if (!bulkSubmitting) setBulkOpen(false);
        }}
        footer={
          <>
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              disabled={bulkSubmitting}
              className="btn-outline btn-sm"
            >
              Đóng
            </button>
            <button
              type="submit"
              form="admin-reconcile-pending-form"
              disabled={bulkSubmitting}
              className="btn-primary btn-sm disabled:opacity-60"
            >
              {bulkSubmitting ? "Đang đối soát…" : "Bắt đầu đối soát"}
            </button>
          </>
        }
      >
        <form id="admin-reconcile-pending-form" onSubmit={handleBulk} className="space-y-4">
          <AdminBanner tone="brand">
            Hệ thống sẽ lần lượt kiểm tra các đơn đang ở trạng thái{" "}
            <strong>Chờ thanh toán</strong> với VNPay. Đơn đã thanh toán đúng số tiền sẽ được ghi
            nhận và cộng credit; đơn lệch số tiền sẽ được đánh dấu để xử lý thủ công; đơn còn chờ
            sẽ giữ nguyên.
          </AdminBanner>

          {bulkError && <AdminError message={bulkError} />}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bulk-limit" className="field-label">
                Số đơn tối đa (1–50) <span className="text-danger-500">*</span>
              </label>
              <input
                id="bulk-limit"
                type="number"
                min={1}
                max={50}
                step={1}
                value={bulkLimit}
                onChange={(event) => setBulkLimit(event.target.value)}
                className="field h-10"
              />
            </div>
            <div>
              <label htmlFor="bulk-minutes" className="field-label">
                Chỉ đơn tạo cách đây ít nhất (phút)
              </label>
              <input
                id="bulk-minutes"
                type="number"
                min={0}
                step={1}
                value={bulkMinutes}
                onChange={(event) => setBulkMinutes(event.target.value)}
                className="field h-10"
              />
              <p className="mt-1 text-[11px] text-ink-400">
                0 = kiểm tra mọi đơn đang chờ, không giới hạn thời gian chờ.
              </p>
            </div>
          </div>

          {bulkSummary && (
            <section
              aria-live="polite"
              className="rounded-xl border border-ink-200 bg-ink-50/60 p-4 dark:border-ink-700 dark:bg-ink-950/30"
            >
              <h3 className="flex items-center gap-2 font-display text-[13.5px] font-bold text-ink-900 dark:text-white">
                <FaWallet className="text-[12px] text-brand-600" aria-hidden="true" />
                Kết quả đối soát
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Đã kiểm tra</dt>
                  <dd className="text-[14px] font-extrabold text-ink-900 dark:text-white">
                    {bulkSummary.checked}
                  </dd>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Đã thanh toán</dt>
                  <dd className="text-[14px] font-extrabold text-success-600 dark:text-success-400">
                    {bulkSummary.paid}
                  </dd>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Thất bại</dt>
                  <dd className="text-[14px] font-extrabold text-danger-600 dark:text-danger-400">
                    {bulkSummary.failed}
                  </dd>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Còn chờ</dt>
                  <dd className="text-[14px] font-extrabold text-warning-600 dark:text-warning-400">
                    {bulkSummary.pending}
                  </dd>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Lệch số tiền</dt>
                  <dd className="text-[14px] font-extrabold text-danger-600 dark:text-danger-400">
                    {bulkSummary.flagged}
                  </dd>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Lỗi truy vấn</dt>
                  <dd className="text-[14px] font-extrabold text-ink-700 dark:text-ink-200">
                    {bulkSummary.errors}
                  </dd>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 dark:bg-ink-900">
                  <dt className="text-[11px] text-ink-400">Credit đã cộng</dt>
                  <dd className="text-[14px] font-extrabold text-brand-700 dark:text-brand-300">
                    {bulkSummary.credited}
                  </dd>
                </div>
              </dl>

              {bulkSummary.results.length > 0 && (
                <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                  {bulkSummary.results.map((item) => (
                    <li
                      key={item.orderId}
                      className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[12px] dark:border-ink-700 dark:bg-ink-900"
                    >
                      <p className="font-mono text-[11.5px] font-semibold text-ink-900 dark:text-white">
                        {item.txnRef}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-ink-500 dark:text-ink-400">
                        {ADMIN_RECONCILE_STATUS_LABELS[item.status] || item.status}
                        {item.credited ? " · Đã cộng credit" : ""}
                        {item.message ? ` · ${item.message}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </form>
      </AdminModal>
    </div>
  );
};
