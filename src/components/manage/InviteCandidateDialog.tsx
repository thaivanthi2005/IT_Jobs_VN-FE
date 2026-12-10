"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaXmark } from "react-icons/fa6";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import type { CompanyJobOption } from "@/types/api";

export const InviteCandidateDialog = ({
  candidateId,
  candidateName,
  open,
  onClose,
  onSent,
}: {
  candidateId: string;
  candidateName: string;
  open: boolean;
  onClose: () => void;
  onSent?: () => void;
}) => {
  const titleId = useId();
  const [jobs, setJobs] = useState<CompanyJobOption[]>([]);
  const [jobId, setJobId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    setError("");
    setLoading(true);
    const controller = new AbortController();

    fetch(`${API_URL}/company/job/options`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { code?: string; jobs?: CompanyJobOption[] }) => {
        if (data?.code === "success") {
          setJobs(data.jobs || []);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      controller.abort();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    if (!jobId) {
      setError("Vui lòng chọn công việc để gửi lời mời!");
      return;
    }
    if (message.length > 1000) {
      setError("Lời nhắn không được vượt quá 1000 ký tự!");
      return;
    }

    setError("");
    setPending(true);
    try {
      const res = await apiFetch(`${API_URL}/company/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, jobId, message: message.trim() }),
      });
      const data = await res.json();

      if (data.code === "error") {
        setError(data.message || "Không thể gửi lời mời!");
        return;
      }

      toast.success(data.message || "Đã gửi lời mời ứng tuyển!");
      setJobId("");
      setMessage("");
      onSent?.();
      onClose();
    } catch {
      setError("Không kết nối được máy chủ. Nội dung bạn nhập vẫn được giữ nguyên.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/60 p-4 backdrop-blur-sm sm:items-center"
    >
      <div className="w-full max-w-lg rounded-2xl border border-ink-200 bg-white p-5 shadow-xl dark:border-ink-700 dark:bg-ink-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-display text-[16px] font-bold text-ink-900 dark:text-white">
              Mời ứng tuyển
            </h2>
            <p className="mt-1 text-[12.5px] text-ink-500 dark:text-ink-400">
              Gửi lời mời tới <span className="font-semibold">{candidateName || "ứng viên"}</span> cho
              một công việc của công ty bạn.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="btn-ghost h-9 w-9 p-0"
          >
            <FaXmark aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="invite-job" className="field-label">
              Công việc <span className="text-danger-500">*</span>
            </label>
            <select
              id="invite-job"
              className="field h-11"
              value={jobId}
              onChange={(event) => {
                setJobId(event.target.value);
                setError("");
              }}
              disabled={loading}
            >
              <option value="">{loading ? "Đang tải…" : "Chọn công việc"}</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
            {!loading && jobs.length === 0 && (
              <p className="mt-1.5 text-[12px] text-ink-500 dark:text-ink-400">
                Bạn chưa có tin tuyển dụng nào.{" "}
                <Link href="/company-manage/job/create" className="font-semibold text-brand-700 dark:text-brand-300">
                  Đăng tin mới
                </Link>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="invite-message" className="field-label">
              Lời nhắn
            </label>
            <textarea
              id="invite-message"
              className="field min-h-[110px]"
              maxLength={1000}
              value={message}
              placeholder="Giới thiệu ngắn về vị trí và lý do bạn muốn mời ứng viên."
              onChange={(event) => setMessage(event.target.value)}
            />
            <p className="mt-1.5 text-[11.5px] text-ink-400">
              {message.length}/1000 ký tự · Lời mời không tự gửi CV hay thông tin liên hệ của ứng
              viên.
            </p>
          </div>

          {error && (
            <p role="alert" className="text-[12.5px] font-medium text-danger-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-ink-100 pt-4 dark:border-ink-800">
            <button type="button" onClick={onClose} className="btn-outline btn-sm">
              Hủy
            </button>
            <button type="submit" disabled={pending || loading} className="btn-primary btn-sm">
              {pending ? "Đang gửi…" : "Gửi lời mời"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

