"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  FaArrowDown,
  FaArrowUp,
  FaBuilding,
  FaLock,
  FaLockOpen,
  FaMagnifyingGlass,
  FaRotate,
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
import { ADMIN_PERMISSIONS } from "@/config/admin";
import { TRANSACTION_TYPE_LABELS } from "@/config/credits";
import { adminGet, adminSend } from "@/lib/admin-api";
import { formatCredit, formatDateTime, formatVnd } from "@/lib/format";
import type { AdminCompany, AdminTransaction } from "@/types/api";

const STATUS_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang hoạt động" },
  { value: "locked", label: "Đã khoá" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

type CompaniesResponse = {
  companies: AdminCompany[];
  totalRecord: number;
  totalPage: number;
  lockedTotal: number;
};

type CompanyDetailResponse = {
  company: AdminCompany;
  recentTransactions: AdminTransaction[];
};

type CompanyDetail = {
  company: AdminCompany;
  recentTransactions: AdminTransaction[];
};

export const CompaniesClient = () => {
  const { can } = useAdminSession();
  const canManage = can(ADMIN_PERMISSIONS.ACCOUNTS_MANAGE);

  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [lockedTotal, setLockedTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [lockTarget, setLockTarget] = useState<AdminCompany | null>(null);
  const [lockReason, setLockReason] = useState("");
  const [unlockTarget, setUnlockTarget] = useState<AdminCompany | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<CompaniesResponse>("/admin/companies", {
      page,
      limitItems: 15,
      keyword: appliedKeyword || undefined,
      status,
    })
      .then((data) => {
        if (!active) return;
        if (data.code === "error") {
          setError(data.message || "Không thể tải danh sách nhà tuyển dụng!");
          setCompanies([]);
          return;
        }
        setCompanies(data.companies || []);
        setTotalRecord(Number(data.totalRecord) || 0);
        setTotalPage(Number(data.totalPage) || 0);
        setLockedTotal(Number(data.lockedTotal) || 0);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Không thể tải danh sách nhà tuyển dụng!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedKeyword, status, reloadKey]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedKeyword(keyword.trim());
  };

  const openDetail = async (company: AdminCompany) => {
    setDetail({
      company,
      recentTransactions: [],
    });
    setDetailLoading(true);
    try {
      const data = await adminGet<CompanyDetailResponse>(`/admin/companies/${company.id}`);
      if (data.code === "success" && data.company) {
        setDetail({
          company: data.company,
          recentTransactions: data.recentTransactions || [],
        });
      }
    } catch (err) {
      toast.error((err as Error).message || "Không thể tải chi tiết nhà tuyển dụng!");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleLock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lockTarget || submitting) return;
    const reason = lockReason.trim();
    if (reason.length < 3) {
      toast.error("Vui lòng nhập lý do khoá (tối thiểu 3 ký tự)!");
      return;
    }
    setSubmitting(true);
    try {
      const data = await adminSend<{ company?: AdminCompany }>(
        `/admin/companies/${lockTarget.id}/lock`,
        "PATCH",
        { reason }
      );
      if (data.code === "error") {
        toast.error(data.message || "Không thể khoá tài khoản!");
        return;
      }
      toast.success(data.message || "Đã khoá tài khoản nhà tuyển dụng!");
      setLockTarget(null);
      setLockReason("");
      reload();
    } catch (err) {
      toast.error((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlock = async () => {
    if (!unlockTarget || submitting) return;
    setSubmitting(true);
    try {
      const data = await adminSend<{ company?: AdminCompany }>(
        `/admin/companies/${unlockTarget.id}/unlock`,
        "PATCH"
      );
      if (data.code === "error") {
        toast.error(data.message || "Không thể mở khoá tài khoản!");
        return;
      }
      toast.success(data.message || "Đã mở khoá tài khoản nhà tuyển dụng!");
      setUnlockTarget(null);
      reload();
    } catch (err) {
      toast.error((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 dark:border-ink-800 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={handleSearch} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <FaMagnifyingGlass
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400"
                aria-hidden="true"
              />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Tìm theo tên công ty, email, số điện thoại, thành phố…"
                aria-label="Tìm nhà tuyển dụng"
                className="field h-10 pl-9"
              />
            </div>
            <button type="submit" className="btn-primary btn-sm h-10">
              Tìm kiếm
            </button>
          </form>
          <button
            type="button"
            onClick={reload}
            className="btn-outline btn-sm h-10"
            aria-label="Tải lại danh sách"
          >
            <FaRotate className="text-[11px]" aria-hidden="true" />
            Tải lại
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
          {STATUS_FILTERS.map((item) => {
            const active = status === item.value;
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
                {item.value === "locked" && (
                  <span
                    className={`rounded-full px-1.5 text-[10.5px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
                    }`}
                  >
                    {lockedTotal}
                  </span>
                )}
              </button>
            );
          })}
          <span className="ml-auto text-[12px] text-ink-500 dark:text-ink-400">
            {totalRecord} tài khoản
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
        ) : companies.length === 0 ? (
          <div className="p-4">
            <AdminEmpty>
              {appliedKeyword || status !== "all"
                ? "Không có nhà tuyển dụng phù hợp với bộ lọc."
                : "Chưa có tài khoản nhà tuyển dụng nào."}
            </AdminEmpty>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50/60 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-ink-800 dark:bg-ink-950/30">
                <tr>
                  <th className="px-4 py-2.5">Nhà tuyển dụng</th>
                  <th className="px-4 py-2.5">Thành phố</th>
                  <th className="px-4 py-2.5 text-right">Số dư ví</th>
                  <th className="px-4 py-2.5 text-center">Tin đăng</th>
                  <th className="px-4 py-2.5">Trạng thái</th>
                  <th className="px-4 py-2.5">Ngày tạo</th>
                  <th className="px-4 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {companies.map((company) => (
                  <tr key={company.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-[12px] font-extrabold text-brand-700 dark:bg-ink-800 dark:text-brand-300">
                          {company.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={company.logo} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <FaBuilding className="text-[12px]" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate font-bold text-ink-900 dark:text-white">
                            {company.companyName || "(Chưa đặt tên)"}
                          </p>
                          <p className="max-w-[220px] truncate text-[11.5px] text-ink-400">
                            {company.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-600 dark:text-ink-300">
                      {company.city || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-brand-700 dark:text-brand-300">
                      {formatCredit(company.walletBalance || 0)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-semibold text-ink-900 dark:text-white">
                        {company.jobCount || 0}
                      </span>
                      {Number(company.removedJobCount || 0) > 0 && (
                        <span className="ml-1 text-[11px] text-danger-500">
                          ({company.removedJobCount} đã gỡ)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {company.locked ? (
                        <span className="badge-danger">Đã khoá</span>
                      ) : (
                        <span className="badge-success">Hoạt động</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-ink-500 dark:text-ink-400">
                      {formatDateTime(company.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(company)}
                          className="btn-outline btn-sm"
                        >
                          Chi tiết
                        </button>
                        {canManage &&
                          (company.locked ? (
                            <button
                              type="button"
                              onClick={() => setUnlockTarget(company)}
                              className="btn-outline btn-sm"
                            >
                              <FaLockOpen className="text-[10px]" aria-hidden="true" />
                              Mở khoá
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setLockReason("");
                                setLockTarget(company);
                              }}
                              className="btn-danger btn-sm"
                            >
                              <FaLock className="text-[10px]" aria-hidden="true" />
                              Khoá
                            </button>
                          ))}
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

      {/* ===== Chi tiết nhà tuyển dụng ===== */}
      <AdminModal
        open={Boolean(detail)}
        title="Chi tiết nhà tuyển dụng"
        onClose={() => setDetail(null)}
        size="lg"
      >
        {detail && (
          <div className="space-y-5">
            {detailLoading && (
              <p className="text-[12px] text-ink-400">Đang tải thông tin mới nhất…</p>
            )}

            <section className="grid gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-ink-200 px-3.5 py-3 dark:border-ink-700">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Số dư ví
                </p>
                <p className="mt-1 text-[14px] font-extrabold text-brand-700 dark:text-brand-300">
                  {formatCredit(detail.company.walletBalance || 0)}
                </p>
                <p className="text-[11px] text-ink-400">
                  ≈ {formatVnd((detail.company.walletBalance || 0) * 1000)}
                </p>
              </div>
              <div className="rounded-xl border border-ink-200 px-3.5 py-3 dark:border-ink-700">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Tin đã đăng
                </p>
                <p className="mt-1 text-[14px] font-extrabold text-ink-900 dark:text-white">
                  {detail.company.jobCount || 0} tin
                </p>
                <p className="text-[11px] text-ink-400">
                  Đã gỡ: {detail.company.removedJobCount || 0}
                </p>
              </div>
              <div className="rounded-xl border border-ink-200 px-3.5 py-3 dark:border-ink-700">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Đã nạp credit
                </p>
                <p className="mt-1 text-[14px] font-extrabold text-ink-900 dark:text-white">
                  {formatVnd(detail.company.paidAmountVnd || 0)}
                </p>
                <p className="text-[11px] text-ink-400">
                  {detail.company.paidOrders || 0} đơn ·{" "}
                  {formatCredit(detail.company.paidCredits || 0)}
                </p>
              </div>
            </section>

            <section>
              <h3 className="mb-1 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                Thông tin tài khoản
              </h3>
              <dl>
                <AdminDetailRow label="Mã công ty">
                  <span className="font-mono text-[12px]">{detail.company.id}</span>
                </AdminDetailRow>
                <AdminDetailRow label="Tên công ty">
                  {detail.company.companyName || "—"}
                </AdminDetailRow>
                <AdminDetailRow label="Email">{detail.company.email}</AdminDetailRow>
                <AdminDetailRow label="Số điện thoại">{detail.company.phone || "—"}</AdminDetailRow>
                <AdminDetailRow label="Thành phố">{detail.company.city || "—"}</AdminDetailRow>
                <AdminDetailRow label="Địa chỉ">{detail.company.address || "—"}</AdminDetailRow>
                <AdminDetailRow label="Trạng thái">
                  {detail.company.locked ? (
                    <span className="badge-danger">Đã khoá</span>
                  ) : (
                    <span className="badge-success">Hoạt động</span>
                  )}
                </AdminDetailRow>
                {detail.company.locked && (
                  <>
                    <AdminDetailRow label="Lý do khoá">
                      {detail.company.lockedReason || "—"}
                    </AdminDetailRow>
                    <AdminDetailRow label="Khoá bởi">
                      {detail.company.lockedBy || "—"}
                    </AdminDetailRow>
                    <AdminDetailRow label="Khoá lúc">
                      {formatDateTime(detail.company.lockedAt)}
                    </AdminDetailRow>
                  </>
                )}
                <AdminDetailRow label="Số lần đăng nhập sai">
                  {detail.company.loginAttempts || 0}
                </AdminDetailRow>
                <AdminDetailRow label="Tạm khoá đến">
                  {formatDateTime(detail.company.lockUntil)}
                </AdminDetailRow>
                <AdminDetailRow label="Ngày tạo">
                  {formatDateTime(detail.company.createdAt)}
                </AdminDetailRow>
              </dl>
            </section>

            <section>
              <h3 className="mb-2 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                Giao dịch credit gần đây
              </h3>
              {detailLoading && detail.recentTransactions.length === 0 ? (
                <AdminLoading rows={2} />
              ) : detail.recentTransactions.length === 0 ? (
                <AdminEmpty>Chưa có giao dịch credit nào.</AdminEmpty>
              ) : (
                <ul className="divide-y divide-ink-100 dark:divide-ink-800">
                  {detail.recentTransactions.map((item) => {
                    const isIn = item.direction === "in";
                    return (
                      <li key={item.id} className="flex items-start gap-3 py-2.5">
                        <span
                          className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            isIn
                              ? "bg-success-50 text-success-600 dark:bg-success-700/20 dark:text-success-400"
                              : "bg-danger-50 text-danger-600 dark:bg-danger-700/20 dark:text-danger-400"
                          }`}
                        >
                          {isIn ? (
                            <FaArrowDown className="text-[9px]" aria-hidden="true" />
                          ) : (
                            <FaArrowUp className="text-[9px]" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-bold text-ink-900 dark:text-white">
                            {TRANSACTION_TYPE_LABELS[item.type] || item.type}
                          </p>
                          {item.description && (
                            <p className="mt-0.5 break-words text-[11.5px] text-ink-500 dark:text-ink-400">
                              {item.description}
                            </p>
                          )}
                          <p className="mt-0.5 text-[11px] text-ink-400">
                            {formatDateTime(item.createdAt)} · Số dư sau:{" "}
                            {formatCredit(item.balanceAfter)}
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
        )}
      </AdminModal>

      {/* ===== Khoá tài khoản ===== */}
      <AdminModal
        open={Boolean(lockTarget)}
        title="Khoá tài khoản nhà tuyển dụng"
        onClose={() => {
          if (!submitting) setLockTarget(null);
        }}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setLockTarget(null)}
              disabled={submitting}
              className="btn-outline btn-sm"
            >
              Huỷ
            </button>
            <button
              type="submit"
              form="admin-lock-company-form"
              disabled={submitting}
              className="btn-danger btn-sm"
            >
              {submitting ? "Đang khoá…" : "Xác nhận khoá"}
            </button>
          </>
        }
      >
        {lockTarget && (
          <form id="admin-lock-company-form" onSubmit={handleLock} className="space-y-4">
            <AdminBanner tone="warning">
              Khoá tài khoản <strong>{lockTarget.companyName || lockTarget.email}</strong> (
              {lockTarget.email}). Công ty sẽ bị đăng xuất ngay, không thể đăng nhập hay đăng tin,
              đẩy tin mới. Số dư ví credit vẫn được giữ nguyên.
            </AdminBanner>
            <div>
              <label htmlFor="lock-company-reason" className="field-label">
                Lý do khoá <span className="text-danger-500">*</span>
              </label>
              <textarea
                id="lock-company-reason"
                value={lockReason}
                onChange={(event) => setLockReason(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ví dụ: Vi phạm điều khoản tuyển dụng, đăng tin sai sự thật…"
                className="field"
              />
            </div>
          </form>
        )}
      </AdminModal>

      {/* ===== Mở khoá tài khoản ===== */}
      <AdminModal
        open={Boolean(unlockTarget)}
        title="Mở khoá tài khoản nhà tuyển dụng"
        onClose={() => {
          if (!submitting) setUnlockTarget(null);
        }}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUnlockTarget(null)}
              disabled={submitting}
              className="btn-outline btn-sm"
            >
              Huỷ
            </button>
            <button
              type="button"
              onClick={handleUnlock}
              disabled={submitting}
              className="btn-primary btn-sm"
            >
              {submitting ? "Đang mở khoá…" : "Xác nhận mở khoá"}
            </button>
          </>
        }
      >
        {unlockTarget && (
          <AdminBanner>
            Mở khoá tài khoản <strong>{unlockTarget.companyName || unlockTarget.email}</strong> (
            {unlockTarget.email})? Bộ đếm đăng nhập sai sẽ được xoá và công ty có thể đăng nhập
            lại bình thường.
          </AdminBanner>
        )}
      </AdminModal>
    </div>
  );
};
