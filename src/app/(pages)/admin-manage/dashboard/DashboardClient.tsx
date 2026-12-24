"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  FaArrowDown,
  FaArrowUp,
  FaBriefcase,
  FaBuilding,
  FaCreditCard,
  FaRotate,
  FaUsers,
  FaWallet,
} from "react-icons/fa6";
import { AdminEmpty, AdminError, AdminLoading } from "@/components/admin/AdminUi";
import {
  TOPUP_ORDER_STATUS_BADGES,
  TOPUP_ORDER_STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
} from "@/config/credits";
import { adminGet } from "@/lib/admin-api";
import { formatCredit, formatDateTime, formatVnd } from "@/lib/format";
import type {
  AdminDashboardMetrics,
  AdminOrder,
  AdminTransaction,
} from "@/types/api";

type DashboardData = {
  metrics: AdminDashboardMetrics;
  recentOrders: AdminOrder[];
  recentTransactions: AdminTransaction[];
};

const StatCard = ({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
}) => (
  <div className="rounded-xl border border-ink-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
    <div className="flex items-start justify-between gap-2">
      <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      {icon && (
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-[12px] text-brand-600 dark:bg-brand-900/30 dark:text-brand-300">
          {icon}
        </span>
      )}
    </div>
    <p className="mt-1.5 font-display text-[22px] font-extrabold tracking-tight text-ink-900 dark:text-white">
      {value}
    </p>
    {hint && <p className="mt-1 text-[11.5px] leading-snug text-ink-500 dark:text-ink-400">{hint}</p>}
  </div>
);

export const DashboardClient = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<DashboardData>("/admin/dashboard")
      .then((res) => {
        if (!active) return;
        if (res.code === "error" || !res.metrics) {
          setError(res.message || "Không thể lấy số liệu dashboard!");
          return;
        }
        setData({
          metrics: res.metrics,
          recentOrders: res.recentOrders || [],
          recentTransactions: res.recentTransactions || [],
        });
      })
      .catch((err: unknown) => {
        if (active) setError((err as Error).message || "Không thể lấy số liệu dashboard!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (loading && !data) return <AdminLoading rows={6} />;
  if (error && !data) {
    return (
      <div className="space-y-3">
        <AdminError message={error} />
        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          className="btn-outline btn-sm"
        >
          <FaRotate className="text-[11px]" aria-hidden="true" />
          Thử lại
        </button>
      </div>
    );
  }
  if (!data) return null;

  const { metrics, recentOrders, recentTransactions } = data;
  const { revenue, orders, credits } = metrics;
  const maxDay = Math.max(1, ...revenue.byDay.map((day) => day.amountVnd));
  const hasChartRevenue = revenue.byDay.some((day) => day.amountVnd > 0);

  return (
    <div className="space-y-6">
      {error && <AdminError message={error} />}

      {/* ===== Doanh thu chính ===== */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Doanh thu hôm nay"
          value={formatVnd(revenue.todayVnd)}
          hint={`${revenue.todayOrders} đơn đã thanh toán`}
          icon={<FaCreditCard aria-hidden="true" />}
        />
        <StatCard
          label="Doanh thu tháng này"
          value={formatVnd(revenue.monthVnd)}
          hint={`${revenue.monthOrders} đơn đã thanh toán`}
          icon={<FaCreditCard aria-hidden="true" />}
        />
        <StatCard
          label="Tổng doanh thu"
          value={formatVnd(revenue.totalVnd)}
          hint={`${revenue.totalOrders} đơn · ${formatCredit(revenue.totalCredits)}`}
          icon={<FaWallet aria-hidden="true" />}
        />
        <StatCard
          label="Số dư ví toàn hệ thống"
          value={formatCredit(credits.walletBalanceTotal)}
          hint={`${credits.wallets} ví nhà tuyển dụng`}
          icon={<FaWallet aria-hidden="true" />}
        />
      </section>

      {/* ===== Quy mô hệ thống ===== */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-[14px] font-bold text-ink-900 dark:text-white">
              <FaUsers className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Ứng viên
            </h2>
            <span className="badge-neutral">{metrics.users.total} tài khoản</span>
          </div>
          <p className="mt-3 text-[12.5px] text-ink-500 dark:text-ink-400">
            Đang hoạt động: <strong className="text-ink-900 dark:text-white">{metrics.users.active}</strong>
            {" · "}Đã khoá:{" "}
            <strong className={metrics.users.locked > 0 ? "text-danger-600 dark:text-danger-400" : "text-ink-900 dark:text-white"}>
              {metrics.users.locked}
            </strong>
          </p>
        </div>
        <div className="surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-[14px] font-bold text-ink-900 dark:text-white">
              <FaBuilding className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Nhà tuyển dụng
            </h2>
            <span className="badge-neutral">{metrics.companies.total} tài khoản</span>
          </div>
          <p className="mt-3 text-[12.5px] text-ink-500 dark:text-ink-400">
            Đang hoạt động:{" "}
            <strong className="text-ink-900 dark:text-white">{metrics.companies.active}</strong>
            {" · "}Đã khoá:{" "}
            <strong className={metrics.companies.locked > 0 ? "text-danger-600 dark:text-danger-400" : "text-ink-900 dark:text-white"}>
              {metrics.companies.locked}
            </strong>
          </p>
        </div>
        <div className="surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-[14px] font-bold text-ink-900 dark:text-white">
              <FaBriefcase className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Tin tuyển dụng
            </h2>
            <span className="badge-neutral">{metrics.jobs.total} tin</span>
          </div>
          <p className="mt-3 text-[12.5px] text-ink-500 dark:text-ink-400">
            Đang hiển thị: <strong className="text-ink-900 dark:text-white">{metrics.jobs.active}</strong>
            {" · "}Hết hạn: {metrics.jobs.expired}
            {" · "}Đã gỡ: {metrics.jobs.removed}
            {" · "}Đẩy TOP: {metrics.jobs.boosted}
          </p>
        </div>
        <div className="surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-[14px] font-bold text-ink-900 dark:text-white">
              <FaCreditCard className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Đơn nạp credit
            </h2>
            <span className="badge-neutral">{orders.all} đơn</span>
          </div>
          <p className="mt-3 text-[12.5px] text-ink-500 dark:text-ink-400">
            Chờ thanh toán: <strong className="text-warning-600 dark:text-warning-400">{orders.pending}</strong>
            {" · "}Đã thanh toán: {orders.paid}
            {" · "}Thất bại: {orders.failed}
            {" · "}Đã hủy: {orders.cancelled}
          </p>
          {orders.pendingAmountVnd > 0 && (
            <p className="mt-1 text-[11.5px] text-ink-400">
              Giá trị đơn đang chờ: {formatVnd(orders.pendingAmountVnd)}
            </p>
          )}
        </div>
      </section>

      {/* ===== Doanh thu 14 ngày ===== */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
            Doanh thu 14 ngày gần nhất
          </h2>
          <span className="text-[12px] text-ink-500 dark:text-ink-400">
            Tổng: {formatVnd(revenue.byDay.reduce((sum, day) => sum + day.amountVnd, 0))}
          </span>
        </div>
        {!hasChartRevenue ? (
          <div className="mt-4">
            <AdminEmpty>Chưa phát sinh doanh thu trong 14 ngày gần đây.</AdminEmpty>
          </div>
        ) : (
          <div className="mt-5 flex h-44 items-end gap-1.5 sm:gap-2.5">
            {revenue.byDay.map((day) => {
              const height = day.amountVnd > 0 ? Math.max(6, Math.round((day.amountVnd / maxDay) * 100)) : 0;
              return (
                <div
                  key={day.date}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                  title={`${day.date}: ${formatVnd(day.amountVnd)} · ${day.orders} đơn · ${formatCredit(day.credits)}`}
                >
                  <span className="hidden text-[9.5px] font-semibold text-ink-400 sm:block">
                    {day.amountVnd > 0 ? `${Math.round(day.amountVnd / 1000)}k` : ""}
                  </span>
                  <div className="flex h-28 w-full items-end">
                    <div
                      className={`w-full rounded-t-md ${
                        day.amountVnd > 0 ? "bg-brand-500/85" : "bg-ink-100 dark:bg-ink-800"
                      }`}
                      style={{ height: day.amountVnd > 0 ? `${height}%` : "2px" }}
                    />
                  </div>
                  <span className="text-[9.5px] text-ink-400">
                    {day.date.slice(8, 10)}/{day.date.slice(5, 7)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ===== Doanh thu theo gói ===== */}
        <section className="surface p-5 sm:p-6">
          <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
            Doanh thu theo gói nạp
          </h2>
          {revenue.byPack.length === 0 ? (
            <div className="mt-4">
              <AdminEmpty>Chưa có gói nạp nào được thanh toán.</AdminEmpty>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink-100 dark:divide-ink-800">
              {revenue.byPack.map((pack) => (
                <li key={pack.packId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-ink-900 dark:text-white">
                      {pack.packName || pack.packId}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-ink-400">
                      {pack.orders} đơn · {formatCredit(pack.credits)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[13px] font-extrabold text-brand-700 dark:text-brand-300">
                    {formatVnd(pack.amountVnd)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ===== Credit đã bán / đã dùng ===== */}
        <section className="surface p-5 sm:p-6">
          <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
            Dòng credit toàn hệ thống
          </h2>
          <dl className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Credit đã nạp
              </dt>
              <dd className="mt-1 text-[14px] font-extrabold text-success-600 dark:text-success-400">
                +{Number(credits.topupTotal || 0).toLocaleString("vi-VN")} credit
              </dd>
            </div>
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Credit đã tiêu
              </dt>
              <dd className="mt-1 text-[14px] font-extrabold text-ink-900 dark:text-white">
                {Number(credits.spentTotal || 0).toLocaleString("vi-VN")} credit
              </dd>
              <dd className="mt-0.5 text-[11px] text-ink-400">
                Đăng tin: {Number(credits.spentOnJobs || 0).toLocaleString("vi-VN")} · Đẩy TOP:{" "}
                {Number(credits.spentOnBoost || 0).toLocaleString("vi-VN")}
              </dd>
            </div>
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Hoàn credit đẩy TOP
              </dt>
              <dd className="mt-1 text-[14px] font-extrabold text-ink-900 dark:text-white">
                {Number(credits.boostRefundTotal || 0).toLocaleString("vi-VN")} credit
              </dd>
            </div>
            <div className="rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                Cộng credit thủ công
              </dt>
              <dd className="mt-1 text-[14px] font-extrabold text-ink-900 dark:text-white">
                {Number(credits.adminRefundTotal || 0).toLocaleString("vi-VN")} credit
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* ===== Top công ty ===== */}
      <section className="surface p-5 sm:p-6">
        <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
          Top nhà tuyển dụng chi tiêu
        </h2>
        {metrics.topCompanies.length === 0 ? (
          <div className="mt-4">
            <AdminEmpty>Chưa có công ty nào nạp credit.</AdminEmpty>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50/60 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-ink-800 dark:bg-ink-950/30">
                <tr>
                  <th className="px-3 py-2.5">Nhà tuyển dụng</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5 text-right">Số đơn</th>
                  <th className="px-3 py-2.5 text-right">Credit</th>
                  <th className="px-3 py-2.5 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {metrics.topCompanies.map((company) => (
                  <tr key={company.companyId}>
                    <td className="px-3 py-2.5 font-semibold text-ink-900 dark:text-white">
                      {company.companyName || "(Không tên)"}
                    </td>
                    <td className="px-3 py-2.5 text-ink-500 dark:text-ink-400">
                      {company.companyEmail || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right">{company.orders}</td>
                    <td className="px-3 py-2.5 text-right">{formatCredit(company.credits)}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-brand-700 dark:text-brand-300">
                      {formatVnd(company.amountVnd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ===== Đơn nạp gần đây ===== */}
        <section className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
              Đơn nạp gần đây
            </h2>
            <span className="text-[11px] text-ink-400">5 đơn mới nhất</span>
          </div>
          {recentOrders.length === 0 ? (
            <div className="mt-4">
              <AdminEmpty>Chưa có đơn nạp nào.</AdminEmpty>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink-100 dark:divide-ink-800">
              {recentOrders.map((order) => (
                <li key={order.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-ink-900 dark:text-white">
                      {order.companyName || "(Không tên)"} · {order.packName || order.packId}
                    </p>
                    <p className="mt-0.5 break-all text-[11.5px] text-ink-400">
                      {formatVnd(order.amountVnd)} · +{formatCredit(order.credits)} ·{" "}
                      {formatDateTime(order.paidAt || order.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 ${TOPUP_ORDER_STATUS_BADGES[order.status] || "badge-neutral"}`}
                  >
                    {TOPUP_ORDER_STATUS_LABELS[order.status] || order.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ===== Giao dịch credit gần đây ===== */}
        <section className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
              Giao dịch credit gần đây
            </h2>
            <span className="text-[11px] text-ink-400">5 giao dịch mới nhất</span>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="mt-4">
              <AdminEmpty>Chưa có giao dịch credit nào.</AdminEmpty>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink-100 dark:divide-ink-800">
              {recentTransactions.map((item) => {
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
                        <FaArrowDown className="text-[10px]" aria-hidden="true" />
                      ) : (
                        <FaArrowUp className="text-[10px]" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-ink-900 dark:text-white">
                        {TRANSACTION_TYPE_LABELS[item.type] || item.type}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-ink-400">
                        {item.companyName || "(Không tên)"} · {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[12.5px] font-extrabold ${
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
        </section>
      </div>

      <p className="text-right text-[11px] text-ink-400">
        Cập nhật lúc {formatDateTime(metrics.generatedAt)}
      </p>
    </div>
  );
};
