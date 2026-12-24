"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  FaArrowRotateLeft,
  FaBolt,
  FaMagnifyingGlass,
  FaRotate,
  FaTrashCan,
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
  ADMIN_BOOST_MODE_LABELS,
  ADMIN_JOB_STATUS_BADGES,
  ADMIN_JOB_STATUS_LABELS,
  ADMIN_PERMISSIONS,
  ADMIN_REMOVED_BY_LABELS,
} from "@/config/admin";
import { TRANSACTION_TYPE_LABELS } from "@/config/credits";
import { getPositionLabel, getWorkingFormLabel } from "@/config/variable";
import { adminGet, adminSend } from "@/lib/admin-api";
import { formatCredit, formatDateTime, formatSalary } from "@/lib/format";
import type { AdminCompany, AdminJob, AdminTransaction } from "@/types/api";

const STATUS_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang hiển thị" },
  { value: "boosted", label: "Đang đẩy TOP" },
  { value: "expired", label: "Hết hạn" },
  { value: "removed", label: "Đã gỡ" },
] as const;

type JobStatusFilter = (typeof STATUS_FILTERS)[number]["value"];

type JobsResponse = {
  jobs: AdminJob[];
  totalRecord: number;
  totalPage: number;
  removedTotal: number;
  boostedTotal: number;
};

type JobDetail = {
  job: AdminJob;
  company: AdminCompany | null;
  transactions: AdminTransaction[];
};

const canRestore = (job: AdminJob) =>
  job.status === "removed" &&
  job.removedBy === "admin" &&
  (!job.expiresAt || new Date(job.expiresAt).getTime() > Date.now());

export const JobsClient = () => {
  const { can } = useAdminSession();
  const canModerate = can(ADMIN_PERMISSIONS.JOBS_MODERATE);

  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [status, setStatus] = useState<JobStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [removedTotal, setRemovedTotal] = useState(0);
  const [boostedTotal, setBoostedTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [removeTarget, setRemoveTarget] = useState<AdminJob | null>(null);
  const [removeReason, setRemoveReason] = useState("");
  const [restoreTarget, setRestoreTarget] = useState<AdminJob | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<JobsResponse>("/admin/jobs", {
      page,
      limitItems: 15,
      keyword: appliedKeyword || undefined,
      status,
    })
      .then((data) => {
        if (!active) return;
        if (data.code === "error") {
          setError(data.message || "Không thể tải danh sách tin tuyển dụng!");
          setJobs([]);
          return;
        }
        setJobs(data.jobs || []);
        setTotalRecord(Number(data.totalRecord) || 0);
        setTotalPage(Number(data.totalPage) || 0);
        setRemovedTotal(Number(data.removedTotal) || 0);
        setBoostedTotal(Number(data.boostedTotal) || 0);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Không thể tải danh sách tin tuyển dụng!");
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

  const openDetail = async (job: AdminJob) => {
    setDetail({ job, company: null, transactions: [] });
    setDetailError("");
    setDetailLoading(true);
    try {
      const data = await adminGet<JobDetail>(`/admin/jobs/${job.id}`);
      if (data.code === "error") {
        setDetailError(data.message || "Không thể tải chi tiết tin tuyển dụng!");
        return;
      }
      setDetail({
        job: data.job || job,
        company: data.company || null,
        transactions: data.transactions || [],
      });
    } catch (err) {
      setDetailError((err as Error).message || "Không thể tải chi tiết tin tuyển dụng!");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRemove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!removeTarget || submitting) return;
    const reason = removeReason.trim();
    if (reason.length < 3) {
      toast.error("Vui lòng nhập lý do gỡ tin (tối thiểu 3 ký tự)!");
      return;
    }
    setSubmitting(true);
    try {
      const data = await adminSend<{ job?: AdminJob }>(
        `/admin/jobs/${removeTarget.id}/remove`,
        "POST",
        { reason }
      );
      if (data.code === "error") {
        toast.error(data.message || "Không thể gỡ tin tuyển dụng!");
        return;
      }
      toast.success(data.message || "Đã gỡ tin tuyển dụng!");
      setRemoveTarget(null);
      setRemoveReason("");
      reload();
    } catch (err) {
      toast.error((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestore = async () => {
    if (!restoreTarget || submitting) return;
    setSubmitting(true);
    try {
      const data = await adminSend<{ job?: AdminJob }>(
        `/admin/jobs/${restoreTarget.id}/restore`,
        "POST"
      );
      if (data.code === "error") {
        toast.error(data.message || "Không thể khôi phục tin tuyển dụng!");
        return;
      }
      toast.success(data.message || "Đã khôi phục tin tuyển dụng!");
      setRestoreTarget(null);
      reload();
    } catch (err) {
      toast.error((err as Error).message || "Không kết nối được máy chủ!");
    } finally {
      setSubmitting(false);
    }
  };

  const statusCount = (value: JobStatusFilter) => {
    if (value === "removed") return removedTotal;
    if (value === "boosted") return boostedTotal;
    return null;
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
                placeholder="Tìm theo tiêu đề tin, tên công ty hoặc email công ty…"
                aria-label="Tìm tin tuyển dụng"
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
            const count = statusCount(item.value);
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
                {count !== null && (
                  <span
                    className={`rounded-full px-1.5 text-[10.5px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
          <span className="ml-auto text-[12px] text-ink-500 dark:text-ink-400">
            {totalRecord} tin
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
        ) : jobs.length === 0 ? (
          <div className="p-4">
            <AdminEmpty>
              {appliedKeyword || status !== "all"
                ? "Không có tin tuyển dụng phù hợp với bộ lọc."
                : "Chưa có tin tuyển dụng nào."}
            </AdminEmpty>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-ink-100 dark:divide-ink-800">
            {jobs.map((job) => (
              <li key={job.id} className="px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13.5px] font-bold text-ink-900 dark:text-white">
                        {job.title || "(Không tiêu đề)"}
                      </p>
                      <span className={ADMIN_JOB_STATUS_BADGES[job.status] || "badge-neutral"}>
                        {ADMIN_JOB_STATUS_LABELS[job.status] || job.status}
                      </span>
                      {job.boosted && (
                        <span className="badge-brand">
                          <FaBolt className="text-[9px]" aria-hidden="true" />
                          Đẩy TOP
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-[12px] text-ink-500 dark:text-ink-400">
                      {job.companyName || "(Không tên)"}
                      {job.companyEmail ? ` · ${job.companyEmail}` : ""}
                    </p>

                    <p className="mt-0.5 text-[11.5px] text-ink-400">
                      {formatSalary(job.salaryMin, job.salaryMax, job.currency || "USD")} ·{" "}
                      {getPositionLabel(job.position)} · {getWorkingFormLabel(job.workingForm)} · Đăng{" "}
                      {formatDateTime(job.createdAt)}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-ink-400">
                      Hạn đăng: {formatDateTime(job.expiresAt)} ({job.durationDays} ngày ·{" "}
                      {formatCredit(job.postingCredits)})
                      {job.boosted && job.boostUntil
                        ? ` · Đẩy TOP đến ${formatDateTime(job.boostUntil)} (${job.boostMode})`
                        : ""}
                    </p>

                    {job.status === "removed" && (
                      <p className="mt-1 text-[11.5px] text-danger-600 dark:text-danger-400">
                        {ADMIN_REMOVED_BY_LABELS[job.removedBy] || "Đã gỡ"}
                        {job.removalReason ? `: ${job.removalReason}` : ""}
                        {job.moderatedBy ? ` · Xử lý bởi ${job.moderatedBy}` : ""}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(job)}
                      className="btn-outline btn-sm"
                    >
                      Chi tiết
                    </button>
                    {canModerate && job.status !== "removed" && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemoveReason("");
                          setRemoveTarget(job);
                        }}
                        className="btn-danger btn-sm"
                      >
                        <FaTrashCan className="text-[10px]" aria-hidden="true" />
                        Gỡ tin
                      </button>
                    )}
                    {canModerate && canRestore(job) && (
                      <button
                        type="button"
                        onClick={() => setRestoreTarget(job)}
                        className="btn-outline btn-sm"
                      >
                        <FaArrowRotateLeft className="text-[10px]" aria-hidden="true" />
                        Khôi phục
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="px-4 pb-4">
          <Pagination page={page} totalPage={totalPage} onChange={setPage} className="mt-4" />
        </div>
      </div>

      {/* ===== Chi tiết tin ===== */}
      <AdminModal
        open={Boolean(detail)}
        title="Chi tiết tin tuyển dụng"
        onClose={() => setDetail(null)}
        size="lg"
      >
        {detail && (
          <div className="space-y-5">
            {detailLoading && <AdminLoading rows={2} />}
            {detailError && <AdminError message={detailError} />}

            <section>
              <h3 className="mb-1 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                Tin tuyển dụng
              </h3>
              <dl>
                <AdminDetailRow label="Tiêu đề">{detail.job.title || "—"}</AdminDetailRow>
                <AdminDetailRow label="Trạng thái">
                  <span className={ADMIN_JOB_STATUS_BADGES[detail.job.status] || "badge-neutral"}>
                    {ADMIN_JOB_STATUS_LABELS[detail.job.status] || detail.job.status}
                  </span>
                  {detail.job.boosted && (
                    <span className="badge-brand ml-2">
                      <FaBolt className="text-[9px]" aria-hidden="true" />
                      Đẩy TOP
                    </span>
                  )}
                </AdminDetailRow>
                <AdminDetailRow label="Lương">
                  {formatSalary(
                    detail.job.salaryMin,
                    detail.job.salaryMax,
                    detail.job.currency || "USD"
                  )}
                </AdminDetailRow>
                <AdminDetailRow label="Vị trí">{getPositionLabel(detail.job.position)}</AdminDetailRow>
                <AdminDetailRow label="Hình thức">
                  {getWorkingFormLabel(detail.job.workingForm)}
                </AdminDetailRow>
                <AdminDetailRow label="Kỹ năng">
                  {detail.job.technologies?.length ? (
                    <span className="flex flex-wrap gap-1.5">
                      {detail.job.technologies.map((tech) => (
                        <span key={tech} className="chip">
                          {tech}
                        </span>
                      ))}
                    </span>
                  ) : (
                    "—"
                  )}
                </AdminDetailRow>
                <AdminDetailRow label="Hạn đăng">
                  {formatDateTime(detail.job.expiresAt)} · {detail.job.durationDays} ngày ·{" "}
                  {formatCredit(detail.job.postingCredits)}
                </AdminDetailRow>
                <AdminDetailRow label="Đẩy TOP">
                  {detail.job.boosted
                    ? `${ADMIN_BOOST_MODE_LABELS[detail.job.boostMode] || detail.job.boostMode} · bắt đầu ${formatDateTime(
                        detail.job.boostStartedAt
                      )} · đến ${formatDateTime(detail.job.boostUntil)}`
                    : ADMIN_BOOST_MODE_LABELS[detail.job.boostMode] || "Không đẩy TOP"}
                </AdminDetailRow>
                {detail.job.boostMode === "prepaid" && (
                  <AdminDetailRow label="Gói đẩy trả trước">
                    {detail.job.boostPackageDays} ngày ·{" "}
                    {formatCredit(detail.job.boostCreditsPaid)}
                  </AdminDetailRow>
                )}
                <AdminDetailRow label="Ngày tạo">{formatDateTime(detail.job.createdAt)}</AdminDetailRow>
                {detail.job.status === "removed" && (
                  <>
                    <AdminDetailRow label="Gỡ bởi">
                      {ADMIN_REMOVED_BY_LABELS[detail.job.removedBy] || detail.job.removedBy || "—"}
                      {detail.job.moderatedBy ? ` (${detail.job.moderatedBy})` : ""}
                    </AdminDetailRow>
                    <AdminDetailRow label="Lý do gỡ">
                      {detail.job.removalReason || "—"}
                    </AdminDetailRow>
                    <AdminDetailRow label="Gỡ lúc">
                      {formatDateTime(detail.job.removedAt)}
                    </AdminDetailRow>
                  </>
                )}
                <AdminDetailRow label="Mô tả">
                  <span className="whitespace-pre-line">
                    {detail.job.description || "—"}
                  </span>
                </AdminDetailRow>
              </dl>
              {detail.job.images && detail.job.images.length > 0 && (
                <div className="mt-3">
                  <p className="mb-2 text-[12px] font-semibold text-ink-400">Hình ảnh</p>
                  <div className="flex flex-wrap gap-2">
                    {detail.job.images.map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={src}
                        src={src}
                        alt=""
                        className="h-20 w-28 rounded-lg border border-ink-200 object-cover dark:border-ink-700"
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>

            {detail.company && (
              <section>
                <h3 className="mb-1 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                  Nhà tuyển dụng
                </h3>
                <dl>
                  <AdminDetailRow label="Tên công ty">
                    {detail.company.companyName || "—"}
                  </AdminDetailRow>
                  <AdminDetailRow label="Email">{detail.company.email || "—"}</AdminDetailRow>
                  <AdminDetailRow label="Điện thoại">{detail.company.phone || "—"}</AdminDetailRow>
                  <AdminDetailRow label="Thành phố">{detail.company.city || "—"}</AdminDetailRow>
                  <AdminDetailRow label="Trạng thái tài khoản">
                    {detail.company.locked ? (
                      <span className="badge-danger">Đã khoá</span>
                    ) : (
                      <span className="badge-success">Hoạt động</span>
                    )}
                  </AdminDetailRow>
                </dl>
              </section>
            )}

            <section>
              <h3 className="mb-2 font-display text-[14px] font-bold text-ink-900 dark:text-white">
                Giao dịch credit liên quan
              </h3>
              {detailLoading && detail.transactions.length === 0 ? (
                <AdminLoading rows={2} />
              ) : detail.transactions.length === 0 ? (
                <AdminEmpty>Không có giao dịch credit nào gắn với tin này.</AdminEmpty>
              ) : (
                <ul className="divide-y divide-ink-100 dark:divide-ink-800">
                  {detail.transactions.map((item) => {
                    const isIn = item.direction === "in";
                    return (
                      <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                        <div className="min-w-0">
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

      {/* ===== Gỡ tin ===== */}
      <AdminModal
        open={Boolean(removeTarget)}
        title="Gỡ tin tuyển dụng"
        onClose={() => {
          if (!submitting) setRemoveTarget(null);
        }}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRemoveTarget(null)}
              disabled={submitting}
              className="btn-outline btn-sm"
            >
              Huỷ
            </button>
            <button
              type="submit"
              form="admin-remove-job-form"
              disabled={submitting}
              className="btn-danger btn-sm"
            >
              {submitting ? "Đang gỡ…" : "Xác nhận gỡ tin"}
            </button>
          </>
        }
      >
        {removeTarget && (
          <form id="admin-remove-job-form" onSubmit={handleRemove} className="space-y-4">
            <AdminBanner tone="danger">
              Gỡ tin <strong>{removeTarget.title}</strong> của công ty{" "}
              <strong>{removeTarget.companyName || "(Không tên)"}</strong>. Tin sẽ bị ẩn khỏi
              hệ thống ngay, gói đẩy TOP dừng lập tức. <strong>Credit đăng tin và đẩy tin đã sử
              dụng KHÔNG được hoàn lại</strong> (kể cả gói đẩy trả trước còn hạn). Công ty sẽ nhận
              thông báo trong ứng dụng.
            </AdminBanner>
            <div>
              <label htmlFor="remove-job-reason" className="field-label">
                Lý do gỡ tin <span className="text-danger-500">*</span>
              </label>
              <textarea
                id="remove-job-reason"
                value={removeReason}
                onChange={(event) => setRemoveReason(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ví dụ: Nội dung lừa đảo, sai sự thật, vi phạm điều khoản…"
                className="field"
              />
            </div>
          </form>
        )}
      </AdminModal>

      {/* ===== Khôi phục tin ===== */}
      <AdminModal
        open={Boolean(restoreTarget)}
        title="Khôi phục tin tuyển dụng"
        onClose={() => {
          if (!submitting) setRestoreTarget(null);
        }}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRestoreTarget(null)}
              disabled={submitting}
              className="btn-outline btn-sm"
            >
              Huỷ
            </button>
            <button
              type="button"
              onClick={handleRestore}
              disabled={submitting}
              className="btn-primary btn-sm"
            >
              {submitting ? "Đang khôi phục…" : "Xác nhận khôi phục"}
            </button>
          </>
        }
      >
        {restoreTarget && (
          <AdminBanner>
            Khôi phục tin <strong>{restoreTarget.title}</strong> của công ty{" "}
            <strong>{restoreTarget.companyName || "(Không tên)"}</strong>? Tin sẽ hiển thị công
            khai trở lại theo thời hạn đăng còn lại. Gói đẩy TOP (nếu có) không được khôi phục tự
            động.
          </AdminBanner>
        )}
      </AdminModal>
    </div>
  );
};
