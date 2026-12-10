"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Toaster, toast } from "sonner";
import { FaBuilding, FaCheck, FaClock, FaEnvelopeOpenText, FaXmark } from "react-icons/fa6";
import { Badge } from "@/components/ui/Badge";
import { LogoBox } from "@/components/ui/LogoBox";
import { EmptyState } from "@/components/ui/States";
import { Pagination } from "@/components/ui/Pagination";
import { Salary } from "@/components/currency/Salary";
import { API_URL, getPositionLabel, getWorkingFormLabel } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import type { CandidateInvitation, InvitationStatus } from "@/types/api";

const STATUS_META: Record<
  InvitationStatus,
  { label: string; tone: "warning" | "success" | "danger" | "neutral"; dot: string }
> = {
  pending: { label: "Đang chờ phản hồi", tone: "warning", dot: "bg-warning-500" },
  accepted: { label: "Đã chấp nhận", tone: "success", dot: "bg-success-500" },
  declined: { label: "Đã từ chối", tone: "danger", dot: "bg-danger-500" },
  withdrawn: { label: "Công ty đã rút", tone: "neutral", dot: "bg-ink-400" },
};

const FILTERS: { label: string; value: "" | InvitationStatus }[] = [
  { label: "Tất cả", value: "" },
  { label: "Đang chờ", value: "pending" },
  { label: "Đã chấp nhận", value: "accepted" },
  { label: "Đã từ chối", value: "declined" },
];

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const InvitationInbox = () => {
  const [filter, setFilter] = useState<"" | InvitationStatus>("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<CandidateInvitation[]>([]);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    const query = new URLSearchParams({ page: `${page}`, limitItems: "10" });
    if (filter) query.set("status", filter);

    fetch(`${API_URL}/user/invitations?${query.toString()}`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { code?: string; invitations?: CandidateInvitation[]; totalPage?: number }) => {
        if (data?.code === "success") {
          setItems(data.invitations || []);
          setTotalPage(Number(data.totalPage) || 0);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [page, filter, reloadKey]);

  const respond = async (invitation: CandidateInvitation, status: "accepted" | "declined") => {
    if (pendingId) return;
    setPendingId(invitation.id);
    try {
      const res = await apiFetch(`${API_URL}/user/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.code === "error") {
        toast.error(data.message || "Không thể phản hồi lời mời!");
        return;
      }
      toast.success(data.message || "Đã phản hồi lời mời!");
      setItems((prev) =>
        prev.map((item) =>
          item.id === invitation.id
            ? { ...item, status, respondedAt: new Date().toISOString() }
            : item
        )
      );
    } catch {
      toast.error("Không kết nối được máy chủ!");
    } finally {
      setPendingId("");
    }
  };

  return (
    <>
      <Toaster richColors position="top-right" />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value || "all"}
            type="button"
            onClick={() => {
              setFilter(item.value);
              setPage(1);
            }}
            aria-pressed={filter === item.value}
            className={filter === item.value ? "btn-primary btn-sm" : "btn-outline btn-sm"}
          >
            {item.label}
          </button>
        ))}
        <button type="button" onClick={reload} className="btn-ghost btn-sm ml-auto">
          Làm mới
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="surface h-[150px] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FaEnvelopeOpenText />}
          title="Chưa có lời mời nào"
          description="Khi nhà tuyển dụng mời bạn ứng tuyển một công việc, lời mời sẽ xuất hiện ở đây."
        />
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((item) => {
              const meta = STATUS_META[item.status] || STATUS_META.pending;
              return (
                <li key={item.id} className="surface p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <LogoBox
                      src={item.company?.logo}
                      name={item.company?.companyName || "Công ty"}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
                          {item.job?.title || "Công việc không còn tồn tại"}
                        </h2>
                        <Badge tone={meta.tone} dot={meta.dot}>
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-500 dark:text-ink-400">
                        <FaBuilding aria-hidden="true" />
                        {item.company?.companyName || "Công ty không còn tồn tại"}
                      </p>
                      {item.job && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink-500 dark:text-ink-400">
                          <span>{getPositionLabel(item.job.position)}</span>
                          <span>{getWorkingFormLabel(item.job.workingForm)}</span>
                          <span className="font-semibold text-success-600 dark:text-success-500">
                            <Salary
                              min={item.job.salaryMin}
                              max={item.job.salaryMax}
                              currency={item.job.currency}
                            />
                          </span>
                        </div>
                      )}
                      {item.message && (
                        <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[13px] leading-relaxed text-ink-700 dark:bg-ink-900/70 dark:text-ink-200">
                          “{item.message}”
                        </p>
                      )}
                      <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-ink-400">
                        <FaClock aria-hidden="true" />
                        Nhận lúc {formatDate(item.createdAt)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                      {item.job && (
                        <Link href={`/job/detail/${item.job.id}`} className="btn-outline btn-sm">
                          Xem việc
                        </Link>
                      )}
                      {item.status === "pending" && (
                        <>
                          <button
                            type="button"
                            disabled={pendingId === item.id}
                            onClick={() => respond(item, "accepted")}
                            className="btn-primary btn-sm"
                          >
                            <FaCheck aria-hidden="true" /> Chấp nhận
                          </button>
                          <button
                            type="button"
                            disabled={pendingId === item.id}
                            onClick={() => respond(item, "declined")}
                            className="btn-outline btn-sm text-danger-600"
                          >
                            <FaXmark aria-hidden="true" /> Từ chối
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {item.status === "accepted" && item.job && (
                    <p className="mt-3 border-t border-ink-100 pt-3 text-[12px] text-ink-500 dark:border-ink-800 dark:text-ink-400">
                      Bạn đã chấp nhận lời mời. Hãy bấm “Xem việc” để tự ứng tuyển và gửi CV nếu
                      muốn — hệ thống không tự gửi thay bạn.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination page={page} totalPage={totalPage} onChange={setPage} />
        </>
      )}
    </>
  );
};

