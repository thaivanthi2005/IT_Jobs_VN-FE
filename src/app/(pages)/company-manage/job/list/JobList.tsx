"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Toaster, toast } from "sonner";
import {
  FaBolt,
  FaBriefcase,
  FaClock,
  FaLocationDot,
  FaPenToSquare,
  FaPlus,
  FaUserTie,
  FaWallet,
} from "react-icons/fa6";
import { BoostDialog } from "@/components/manage/BoostDialog";
import { ButtonDelete } from "@/components/manage/ButtonDelete";
import { LogoBox } from "@/components/ui/LogoBox";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/States";
import { API_URL, getPositionLabel, getWorkingFormLabel } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import { formatCredit, formatDate, formatDateTime, formatSalary } from "@/lib/format";
import type { JobCard } from "@/types/api";

export const JobList = () => {
  const [jobList, setJobList] = useState<JobCard[]>([]);
  const [page, setPage] = useState(1);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [boostJob, setBoostJob] = useState<JobCard | null>(null);
  const [actionJobId, setActionJobId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`${API_URL}/company/job/list?page=${page}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then(
        (data: {
          code?: string;
          jobs?: JobCard[];
          totalPage?: number;
          balance?: number;
        }) => {
          if (data?.code === "success") {
            setJobList(data.jobs || []);
            setTotalPage(Number(data.totalPage) || 0);
            if (typeof data.balance === "number") setBalance(data.balance);
          }
        }
      )
      .catch(() => undefined)
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [page, reloadKey]);

  const reload = () => setReloadKey((value) => value + 1);

  const handleUnboost = async (job: JobCard) => {
    const prepaid = job.boostMode === "prepaid";
    const note = prepaid
      ? `Bạn đang dùng gói trả trước ${job.boostPackageDays || 0} ngày. Gỡ giữa kỳ chỉ được hoàn 50% giá trị những ngày chưa dùng vào ví credit.`
      : "Tin đang đẩy theo ngày (15 credit/ngày). Gỡ đẩy sẽ dừng trừ credit ngay, không hoàn lại phần ngày đã trả.";
    if (!window.confirm(`Gỡ đẩy TOP cho tin "${job.title}"?\n\n${note}`)) return;

    setActionJobId(job.id);
    try {
      const res = await apiFetch(`${API_URL}/company/job/boost/${job.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.code === "error") {
        toast.error(data.message || "Gỡ đẩy thất bại!");
        return;
      }
      toast.success(data.message || "Đã gỡ đẩy tin!");
      if (typeof data.balance === "number") setBalance(data.balance);
      reload();
    } catch {
      toast.error("Không kết nối được máy chủ!");
    } finally {
      setActionJobId(null);
    }
  };

  if (loading && jobList.length === 0) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="surface h-[112px] animate-pulse" />
        ))}
      </div>
    );
  }

  if (jobList.length === 0) {
    return (
      <>
        <Toaster richColors position="top-right" />
        <EmptyState
          title="Chưa có tin tuyển dụng nào"
          description="Tạo tin tuyển dụng đầu tiên để bắt đầu nhận hồ sơ từ ứng viên."
          action={
            <Link href="/company-manage/job/create" className="btn-primary">
              <FaPlus className="text-[11px]" aria-hidden="true" />
              Đăng tin tuyển dụng
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <Toaster richColors position="top-right" />

      <div className="surface mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-700 dark:text-ink-200">
          <FaWallet className="text-brand-600 dark:text-brand-400" aria-hidden="true" />
          Số dư ví:
          <span className="text-brand-700 dark:text-brand-300">
            {balance === null ? "…" : formatCredit(balance)}
          </span>
          <span className="hidden text-[11.5px] font-medium text-ink-400 sm:inline">
            (1 credit = 1.000đ)
          </span>
        </div>
        <Link href="/company-manage/wallet" className="btn-outline btn-sm">
          <FaWallet className="text-[11px]" aria-hidden="true" />
          Nạp credit / Lịch sử
        </Link>
      </div>

      <ul className="space-y-3">
        {jobList.map((job) => {
          const expired = job.status === "expired";
          return (
            <li key={job.id} className="surface p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <LogoBox src={job.companyLogo} name={job.companyName} size="sm" />

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/job/detail/${job.id}`}
                    className="line-clamp-1 font-display text-[15px] font-bold text-ink-900 transition-colors hover:text-brand-700 dark:text-white dark:hover:text-brand-300"
                  >
                    {job.title}
                  </Link>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.boosted && (
                      <span className="badge-warning">
                        <FaBolt className="text-[9px]" aria-hidden="true" />
                        Đang đẩy TOP
                      </span>
                    )}
                    {expired && <span className="badge-danger">Hết hạn</span>}
                    <span className="badge-brand">
                      <FaUserTie className="text-[9px]" aria-hidden="true" />
                      {getPositionLabel(job.position)}
                    </span>
                    <span className="badge-neutral">
                      <FaBriefcase className="text-[9px]" aria-hidden="true" />
                      {getWorkingFormLabel(job.workingForm)}
                    </span>
                    <span className="badge-neutral">
                      <FaLocationDot className="text-[9px]" aria-hidden="true" />
                      {job.companyCity || "—"}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-500 dark:text-ink-400">
                    <span className="inline-flex items-center gap-1">
                      <FaClock className="text-[10px]" aria-hidden="true" />
                      Hạn tin: {formatDate(job.expiresAt)}
                      {job.durationDays ? ` (${job.durationDays} ngày)` : ""}
                    </span>
                    {job.boosted && (
                      <span className="font-semibold text-warning-700 dark:text-warning-400">
                        Đẩy TOP đến {formatDateTime(job.boostUntil)}
                        {job.autoRenewBoost
                          ? " · tự động trừ 15 credit/ngày"
                          : job.boostPackageDays
                          ? ` · gói ${job.boostPackageDays} ngày`
                          : ""}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {job.technologies.slice(0, 5).map((tech) => (
                      <span key={tech} className="chip">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="shrink-0 sm:text-right">
                  <p className="font-display text-[15px] font-extrabold text-success-600 dark:text-success-500">
                    {formatSalary(job.salaryMin, job.salaryMax, job.currency || "USD")}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2 sm:justify-end">
                    {!expired && (
                      <Link
                        href={`/company-manage/job/edit/${job.id}`}
                        className="btn-outline btn-sm"
                      >
                        <FaPenToSquare className="text-[11px]" aria-hidden="true" />
                        Sửa
                      </Link>
                    )}
                    {job.boosted ? (
                      <button
                        type="button"
                        onClick={() => handleUnboost(job)}
                        disabled={actionJobId === job.id}
                        className="btn-outline btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <FaBolt className="text-[11px]" aria-hidden="true" />
                        {actionJobId === job.id ? "Đang gỡ…" : "Gỡ đẩy"}
                      </button>
                    ) : (
                      !expired && (
                        <button
                          type="button"
                          onClick={() => setBoostJob(job)}
                          className="btn-outline btn-sm"
                        >
                          <FaBolt className="text-[11px]" aria-hidden="true" />
                          Đẩy TOP
                        </button>
                      )
                    )}
                    <ButtonDelete
                      api={`${API_URL}/company/job/delete/${job.id}`}
                      item={{ id: job.id, title: job.title }}
                      label="Gỡ tin"
                      className="btn-danger btn-sm"
                      title="Gỡ tin tuyển dụng"
                      confirmLabel="Gỡ tin"
                      pendingLabel="Đang gỡ…"
                      description={
                        <>
                          Tin <span className="font-semibold text-ink-700 dark:text-ink-200">{job.title}</span>{" "}
                          sẽ bị ẩn khỏi trang công khai và dừng mọi khoản trừ đẩy tin.
                          Credit đăng tin không được hoàn. Nếu đang đẩy gói trả trước,
                          bạn được hoàn 50% giá trị những ngày chưa dùng vào ví credit.
                        </>
                      }
                      onDeleteSuccess={(id) =>
                        setJobList((prev) => prev.filter((item) => item.id !== id))
                      }
                      onDeleted={(data) => {
                        toast.success(data.message || "Đã gỡ tin tuyển dụng!");
                        if (typeof data.balance === "number") setBalance(data.balance);
                        setReloadKey((value) => value + 1);
                      }}
                    />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Pagination page={page} totalPage={totalPage} onChange={setPage} />

      {boostJob && (
        <BoostDialog
          job={boostJob}
          balance={balance ?? 0}
          onClose={() => setBoostJob(null)}
          onBoosted={(data) => {
            toast.success(data.message || "Đã đẩy tin lên TOP!");
            if (typeof data.balance === "number") setBalance(data.balance);
            reload();
          }}
        />
      )}
    </>
  );
};
