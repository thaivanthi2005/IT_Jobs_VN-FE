"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Toaster, toast } from "sonner";
import { FaClock, FaPaperPlane } from "react-icons/fa6";
import { Badge } from "@/components/ui/Badge";
import { LogoBox } from "@/components/ui/LogoBox";
import { EmptyState } from "@/components/ui/States";
import { Pagination } from "@/components/ui/Pagination";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import type { CompanyInvitation, InvitationStatus } from "@/types/api";

const STATUS_META: Record<
  InvitationStatus,
  { label: string; tone: "warning" | "success" | "danger" | "neutral"; dot: string }
> = {
  pending: { label: "Đang chờ", tone: "warning", dot: "bg-warning-500" },
  accepted: { label: "Đã chấp nhận", tone: "success", dot: "bg-success-500" },
  declined: { label: "Đã từ chối", tone: "danger", dot: "bg-danger-500" },
  withdrawn: { label: "Đã rút", tone: "neutral", dot: "bg-ink-400" },
};

const FILTERS: { label: string; value: "" | InvitationStatus }[] = [
  { label: "Tất cả", value: "" },
  { label: "Đang chờ", value: "pending" },
  { label: "Đã chấp nhận", value: "accepted" },
  { label: "Đã từ chối", value: "declined" },
  { label: "Đã rút", value: "withdrawn" },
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

export const SentInvitations = () => {
  const [filter, setFilter] = useState<"" | InvitationStatus>("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<CompanyInvitation[]>([]);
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

    fetch(`${API_URL}/company/invitations?${query.toString()}`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { code?: string; invitations?: CompanyInvitation[]; totalPage?: number }) => {
        if (data?.code === "success") {
          setItems(data.invitations || []);
          setTotalPage(Number(data.totalPage) || 0);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [page, filter, reloadKey]);

  const withdraw = async (invitation: CompanyInvitation) => {
    if (pendingId) return;
    setPendingId(invitation.id);
    try {
      const res = await apiFetch(`${API_URL}/company/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "withdrawn" }),
      });
      const data = await res.json();
      if (data.code === "error") {
        toast.error(data.message || "Không thể rút lời mời!");
        return;
      }
      toast.success(data.message || "Đã rút lời mời!");
      setItems((prev) =>
        prev.map((item) => (item.id === invitation.id ? { ...item, status: "withdrawn" } : item))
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
            <div key={index} className="surface h-[110px] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FaPaperPlane />}
          title="Chưa gửi lời mời nào"
          description="Tìm ứng viên phù hợp và gửi lời mời ứng tuyển vào tin tuyển dụng của bạn."
          action={
            <Link href="/company-manage/candidates" className="btn-primary">
              Tìm ứng viên
            </Link>
          }
        />
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((item) => {
              const meta = STATUS_META[item.status] || STATUS_META.pending;
              return (
                <li key={item.id} className="surface p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <LogoBox src={item.candidate?.avatar} name={item.candidate?.displayName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
                          {item.candidate?.displayName || "Ứng viên"}
                        </h2>
                        <Badge tone={meta.tone} dot={meta.dot}>
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-[13px] text-ink-500 dark:text-ink-400">
                        {item.job ? (
                          <>
                            Mời vào{" "}
                            <Link
                              href={`/job/detail/${item.job.id}`}
                              className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
                            >
                              {item.job.title}
                            </Link>
                          </>
                        ) : (
                          <span className="text-ink-400">Công việc không còn tồn tại</span>
                        )}
                      </p>
                      {item.message && (
                        <p className="mt-2 line-clamp-2 text-[12.5px] text-ink-500 dark:text-ink-400">
                          “{item.message}”
                        </p>
                      )}
                      <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-ink-400">
                        <FaClock aria-hidden="true" /> Gửi lúc {formatDate(item.createdAt)}
                        {item.respondedAt && ` · Phản hồi ${formatDate(item.respondedAt)}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {item.status === "pending" && (
                        <button
                          type="button"
                          disabled={pendingId === item.id}
                          onClick={() => withdraw(item)}
                          className="btn-outline btn-sm"
                        >
                          {pendingId === item.id ? "Đang rút…" : "Rút lời mời"}
                        </button>
                      )}
                    </div>
                  </div>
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

