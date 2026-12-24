"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  FaArrowDown,
  FaArrowUp,
  FaBuilding,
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
import { ADMIN_PERMISSIONS } from "@/config/admin";
import { TRANSACTION_TYPE_LABELS } from "@/config/credits";
import { adminGet, adminSend, endOfDayIso, startOfDayIso } from "@/lib/admin-api";
import { formatCredit, formatDateTime, formatVnd } from "@/lib/format";
import type { AdminCompany, AdminTransaction } from "@/types/api";

const TYPE_OPTIONS = [
  "topup",
  "job_post",
  "job_post_refund",
  "boost_daily",
  "boost_prepaid",
  "boost_refund",
  "admin_refund",
] as const;

const DIRECTION_OPTIONS = [
  { value: "all", label: "Tất cả chiều" },
  { value: "in", label: "Credit vào (+)" },
  { value: "out", label: "Credit ra (−)" },
] as const;

type TransactionsResponse = {
  transactions: AdminTransaction[];
  totalRecord: number;
  totalPage: number;
};

type RefundResponse = {
  duplicate?: boolean;
  balance?: number;
  transaction?: AdminTransaction;
};

const makeRequestKey = () => {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `refund-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const CreditsClient = () => {
  const { can } = useAdminSession();
  const canRefund = can(ADMIN_PERMISSIONS.CREDITS_REFUND);

  const [type, setType] = useState("all");
  const [direction, setDirection] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [page, setPage] = useState(1);

  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  /* ===== Cộng credit thủ công ===== */
  const [refundOpen, setRefundOpen] = useState(false);
  const [companyKeyword, setCompanyKeyword] = useState("");
  const [companyResults, setCompanyResults] = useState<AdminCompany[]>([]);
  const [companySearching, setCompanySearching] = useState(false);
  const [companySearchError, setCompanySearchError] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<AdminCompany | null>(null);
  const [creditsInput, setCreditsInput] = useState("");
  const [reason, setReason] = useState("");
  const [requestKey, setRequestKey] = useState("");
  const [refundError, setRefundError] = useState("");
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<TransactionsResponse>("/admin/credits/transactions", {
      page,
      limitItems: 15,
      type: type === "all" ? undefined : type,
      direction: direction === "all" ? undefined : direction,
      keyword: appliedKeyword || undefined,
      from: startOfDayIso(appliedFrom),
      to: endOfDayIso(appliedTo),
    })
      .then((data) => {
        if (!active) return;
        if (data.code === "error") {
          setError(data.message || "Không thể tải sổ cái credit!");
          setTransactions([]);
          return;
        }
        setTransactions(data.transactions || []);
        setTotalRecord(Number(data.totalRecord) || 0);
        setTotalPage(Number(data.totalPage) || 0);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Không thể tải sổ cái credit!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, type, direction, appliedKeyword, appliedFrom, appliedTo, reloadKey]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedKeyword(keyword.trim());
    setAppliedFrom(from);
    setAppliedTo(to);
  };

  const resetFilters = () => {
    setType("all");
    setDirection("all");
    setKeyword("");
    setAppliedKeyword("");
    setFrom("");
    setTo("");
    setAppliedFrom("");
    setAppliedTo("");
    setPage(1);
  };

  const hasFilters =
    type !== "all" ||
    direction !== "all" ||
    Boolean(appliedKeyword) ||
    Boolean(appliedFrom) ||
    Boolean(appliedTo);

  /* ===== Tìm công ty trong modal cộng credit ===== */
  const searchCompanies = useCallback(async (searchKeyword: string) => {
    setCompanySearching(true);
    setCompanySearchError("");
    try {
      const data = await adminGet<{ companies?: AdminCompany[] }>("/admin/companies", {
        page: 1,
        limitItems: 8,
        status: "all",
        keyword: searchKeyword.trim() || undefined,
      });
      if (data.code === "error") {
        setCompanySearchError(data.message || "Không thể tìm nhà tuyển dụng!");
        setCompanyResults([]);
        return;
      }
      setCompanyResults(data.companies || []);
    } catch (err) {
      setCompanySearchError((err as Error).message || "Không thể tìm nhà tuyển dụng!");
      setCompanyResults([]);
    } finally {
      setCompanySearching(false);
    }
  }, []);

  const openRefund = () => {
    setCompanyKeyword("");
    setSelectedCompany(null);
    setCreditsInput("");
    setReason("");
    setRequestKey(makeRequestKey());
    setRefundError("");
    setRefundOpen(true);
    void searchCompanies("");
  };

  const handleRefund = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (refundSubmitting) return;
    setRefundError("");

    if (!selectedCompany) {
      setRefundError("Vui lòng chọn nhà tuyển dụng cần cộng credit!");
      return;
    }
    const credits = Number(creditsInput);
    if (!Number.isInteger(credits) || credits <= 0) {
      setRefundError("Số credit cần cộng phải là số nguyên dương!");
      return;
    }
    if (credits > 100000) {
      setRefundError("Số credit cộng thủ công tối đa 100.000 credit mỗi lần!");
      return;
    }
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      setRefundError("Vui lòng nhập lý do cộng credit (tối thiểu 3 ký tự)!");
      return;
    }
    const cleanKey = requestKey.trim();
    if (cleanKey && !/^[A-Za-z0-9_-]{1,80}$/.test(cleanKey)) {
      setRefundError(
        "Mã chống trùng chỉ gồm chữ cái, chữ số, dấu gạch ngang/dưới và tối đa 80 ký tự!"
      );
      return;
    }

    setRefundSubmitting(true);
    try {
      const data = await adminSend<RefundResponse>("/admin/credits/refund", "POST", {
        companyId: selectedCompany.id,
        credits,
        reason: cleanReason,
        ...(cleanKey ? { idempotencyKey: cleanKey } : {}),
      });
      if (data.code === "error") {
        setRefundError(data.message || "Không thể cộng credit thủ công!");
        return;
      }
      const balanceText =
        typeof data.balance === "number"
          ? `Số dư mới: ${formatCredit(data.balance)}`
          : undefined;
      toast.success(
        data.message ||
          (data.duplicate
            ? "Yêu cầu cộng credit này đã được xử lý trước đó."
            : "Đã cộng credit thủ công!"),
        { description: balanceText }
      );
      setRefundOpen(false);
      reload();
    } catch (err) {
      setRefundError((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setRefundSubmitting(false);
    }
  };

  const previewCredits = Number(creditsInput);
  const previewValid = Number.isInteger(previewCredits) && previewCredits > 0;

  return (
    <div className="space-y-4">
      <div className="surface overflow-hidden">
        <div className="space-y-3 border-b border-ink-100 p-4 dark:border-ink-800">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={handleSearch}
              className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <div className="relative min-w-[200px] flex-1">
                <FaMagnifyingGlass
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400"
                  aria-hidden="true"
                />
                <input
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Tìm theo mô tả, tên hoặc email công ty…"
                  aria-label="Tìm giao dịch credit"
                  className="field h-10 pl-9"
                />
              </div>
              <input
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                aria-label="Từ ngày"
                className="field h-10 w-[150px]"
              />
              <input
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                aria-label="Đến ngày"
                className="field h-10 w-[150px]"
              />
              <button type="submit" className="btn-primary btn-sm h-10">
                Tìm kiếm
              </button>
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="btn-ghost btn-sm h-10">
                  Xoá bộ lọc
                </button>
              )}
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={reload}
                className="btn-outline btn-sm h-10"
                aria-label="Tải lại sổ cái"
              >
                <FaRotate className="text-[11px]" aria-hidden="true" />
                Tải lại
              </button>
              {canRefund && (
                <button type="button" onClick={openRefund} className="btn-primary btn-sm h-10">
                  <FaWallet className="text-[11px]" aria-hidden="true" />
                  Cộng credit thủ công
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              aria-label="Loại giao dịch"
              className="field-select h-10 w-[210px]"
            >
              <option value="all">Loại giao dịch: tất cả</option>
              {TYPE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {TRANSACTION_TYPE_LABELS[value] || value}
                </option>
              ))}
            </select>
            <select
              value={direction}
              onChange={(event) => {
                setDirection(event.target.value);
                setPage(1);
              }}
              aria-label="Chiều giao dịch"
              className="field-select h-10 w-[170px]"
            >
              {DIRECTION_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <span className="ml-auto text-[12px] text-ink-500 dark:text-ink-400">
              {totalRecord} giao dịch
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-4">
            <AdminLoading />
          </div>
        ) : error ? (
          <div className="p-4">
            <AdminError message={error} />
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-4">
            <AdminEmpty>
              {hasFilters
                ? "Không có giao dịch credit nào phù hợp với bộ lọc."
                : "Chưa có giao dịch credit nào trong hệ thống."}
            </AdminEmpty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50/60 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-ink-800 dark:bg-ink-950/30">
                <tr>
                  <th className="px-4 py-2.5">Thời gian</th>
                  <th className="px-4 py-2.5">Nhà tuyển dụng</th>
                  <th className="px-4 py-2.5">Loại giao dịch</th>
                  <th className="px-4 py-2.5">Mô tả</th>
                  <th className="px-4 py-2.5 text-right">Biến động</th>
                  <th className="px-4 py-2.5 text-right">Số dư sau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {transactions.map((item) => {
                  const isIn = item.direction === "in";
                  return (
                    <tr key={item.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-800/30">
                      <td className="whitespace-nowrap px-4 py-3 text-[12px] text-ink-500 dark:text-ink-400">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[190px] truncate font-bold text-ink-900 dark:text-white">
                          {item.companyName || "(Không tên)"}
                        </p>
                        <p className="max-w-[190px] truncate text-[11.5px] text-ink-400">
                          {item.companyEmail || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink-800 dark:text-ink-100">
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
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
                          {TRANSACTION_TYPE_LABELS[item.type] || item.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[320px] break-words text-[12.5px] text-ink-600 dark:text-ink-300">
                          {item.description || "—"}
                        </p>
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 text-right font-extrabold ${
                          isIn
                            ? "text-success-600 dark:text-success-400"
                            : "text-danger-600 dark:text-danger-400"
                        }`}
                      >
                        {isIn ? "+" : "−"}
                        {Number(item.amount || 0).toLocaleString("vi-VN")} credit
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-ink-800 dark:text-ink-100">
                        {formatCredit(item.balanceAfter)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination page={page} totalPage={totalPage} onChange={setPage} className="mt-4" />
        </div>
      </div>

      {/* ===== Modal cộng credit thủ công ===== */}
      <AdminModal
        open={refundOpen}
        title="Cộng credit thủ công cho nhà tuyển dụng"
        onClose={() => {
          if (!refundSubmitting) setRefundOpen(false);
        }}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRefundOpen(false)}
              disabled={refundSubmitting}
              className="btn-outline btn-sm"
            >
              Huỷ
            </button>
            <button
              type="submit"
              form="admin-refund-credits-form"
              disabled={refundSubmitting}
              className="btn-primary btn-sm disabled:opacity-60"
            >
              {refundSubmitting ? "Đang cộng credit…" : "Xác nhận cộng credit"}
            </button>
          </>
        }
      >
        <form id="admin-refund-credits-form" onSubmit={handleRefund} className="space-y-4">
          <AdminBanner tone="warning">
            Thao tác này cộng trực tiếp credit vào ví nhà tuyển dụng (không phát sinh thanh toán
            VNPay). Credit được ghi sổ cái loại <strong>Cộng credit thủ công</strong>, công ty nhận
            thông báo trong ứng dụng và thao tác được lưu vào nhật ký quản trị.
          </AdminBanner>

          {refundError && <AdminError message={refundError} />}

          {/* Chọn công ty */}
          <div>
            <label htmlFor="refund-company-search" className="field-label">
              Nhà tuyển dụng <span className="text-danger-500">*</span>
            </label>
            {selectedCompany ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 dark:border-brand-700 dark:bg-brand-900/20">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-ink-900 dark:text-white">
                    {selectedCompany.companyName || "(Chưa đặt tên)"}
                  </p>
                  <p className="truncate text-[11.5px] text-ink-500 dark:text-ink-400">
                    {selectedCompany.email} · Số dư hiện tại:{" "}
                    <strong className="text-brand-700 dark:text-brand-300">
                      {formatCredit(selectedCompany.walletBalance || 0)}
                    </strong>
                    {selectedCompany.locked ? " · Tài khoản đang bị khoá" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCompany(null)}
                  disabled={refundSubmitting}
                  className="btn-outline btn-sm shrink-0"
                >
                  Đổi công ty
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    id="refund-company-search"
                    value={companyKeyword}
                    onChange={(event) => setCompanyKeyword(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void searchCompanies(companyKeyword);
                      }
                    }}
                    placeholder="Nhập tên công ty hoặc email rồi bấm Tìm…"
                    className="field h-10 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => void searchCompanies(companyKeyword)}
                    disabled={companySearching}
                    className="btn-outline btn-sm h-10 shrink-0 disabled:opacity-60"
                  >
                    <FaMagnifyingGlass className="text-[11px]" aria-hidden="true" />
                    {companySearching ? "Đang tìm…" : "Tìm"}
                  </button>
                </div>

                {companySearchError && (
                  <div className="mt-2">
                    <AdminError message={companySearchError} />
                  </div>
                )}

                {companySearching ? (
                  <div className="mt-2">
                    <AdminLoading rows={2} />
                  </div>
                ) : companyResults.length === 0 ? (
                  <p className="mt-2 text-[12px] text-ink-400">
                    {companySearchError
                      ? ""
                      : "Không tìm thấy nhà tuyển dụng phù hợp. Thử từ khoá khác."}
                  </p>
                ) : (
                  <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-ink-200 p-1.5 dark:border-ink-700">
                    {companyResults.map((company) => (
                      <li key={company.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCompany(company);
                            setRefundError("");
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-brand-50 dark:hover:bg-ink-800"
                        >
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-[12px] text-brand-700 dark:bg-ink-800 dark:text-brand-300">
                            {company.logo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={company.logo}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <FaBuilding className="text-[11px]" aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-bold text-ink-900 dark:text-white">
                              {company.companyName || "(Chưa đặt tên)"}
                            </span>
                            <span className="block truncate text-[11.5px] text-ink-400">
                              {company.email}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[12px] font-extrabold text-brand-700 dark:text-brand-300">
                              {formatCredit(company.walletBalance || 0)}
                            </span>
                            {company.locked && (
                              <span className="badge-danger mt-0.5">Đã khoá</span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>

          {selectedCompany && (
            <dl className="rounded-xl border border-ink-200 px-4 py-2 dark:border-ink-700">
              <AdminDetailRow label="Mã công ty">
                <span className="font-mono text-[12px]">{selectedCompany.id}</span>
              </AdminDetailRow>
              <AdminDetailRow label="Số dư hiện tại">
                {formatCredit(selectedCompany.walletBalance || 0)}
              </AdminDetailRow>
            </dl>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="refund-credits" className="field-label">
                Số credit cần cộng <span className="text-danger-500">*</span>
              </label>
              <input
                id="refund-credits"
                type="number"
                min={1}
                max={100000}
                step={1}
                value={creditsInput}
                onChange={(event) => setCreditsInput(event.target.value)}
                placeholder="Ví dụ: 50"
                className="field h-10"
              />
              <p className="mt-1 text-[11px] text-ink-400">
                Số nguyên từ 1 đến 100.000 credit. 1 credit = 1.000đ.
              </p>
            </div>
            <div>
              <label htmlFor="refund-idempotency" className="field-label">
                Mã chống trùng
              </label>
              <div className="flex gap-2">
                <input
                  id="refund-idempotency"
                  value={requestKey}
                  onChange={(event) => setRequestKey(event.target.value)}
                  maxLength={80}
                  placeholder="Tự sinh nếu để trống"
                  className="field h-10 flex-1 font-mono text-[12px]"
                />
                <button
                  type="button"
                  onClick={() => setRequestKey(makeRequestKey())}
                  className="btn-outline btn-sm h-10 shrink-0"
                  aria-label="Tạo mã chống trùng mới"
                  title="Tạo mã chống trùng mới"
                >
                  <FaRotate className="text-[11px]" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1 text-[11px] text-ink-400">
                Gửi lại cùng mã sẽ không cộng credit lần hai.
              </p>
            </div>
          </div>

          {previewValid && (
            <p className="rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-2.5 text-[12.5px] text-brand-800 dark:border-brand-700 dark:bg-brand-900/20 dark:text-brand-200">
              Sau khi cộng, số dư ví sẽ là{" "}
              <strong>
                {formatCredit((selectedCompany?.walletBalance || 0) + previewCredits)}
              </strong>{" "}
              (tăng {previewCredits.toLocaleString("vi-VN")} credit, tương đương{" "}
              {formatVnd(previewCredits * 1000)}).
            </p>
          )}

          <div>
            <label htmlFor="refund-reason" className="field-label">
              Lý do cộng credit <span className="text-danger-500">*</span>
            </label>
            <textarea
              id="refund-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={300}
              placeholder="Ví dụ: Hoàn credit do sự cố kỹ thuật, bù credit theo thoả thuận hợp tác…"
              className="field"
            />
            <p className="mt-1 text-[11px] text-ink-400">
              Tối thiểu 3 ký tự, tối đa 300 ký tự. Lý do được lưu trong sổ cái và nhật ký thao tác.
            </p>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};
