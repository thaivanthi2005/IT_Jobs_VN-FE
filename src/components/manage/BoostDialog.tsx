"use client";

import { useState } from "react";
import Link from "next/link";
import { FaBolt, FaXmark } from "react-icons/fa6";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import { BOOST_OPTIONS, type BoostPackageId } from "@/config/credits";
import { formatCredit } from "@/lib/format";
import type { JobCard } from "@/types/api";

export const BoostDialog = ({
  job,
  balance,
  onClose,
  onBoosted,
}: {
  job: JobCard;
  balance: number;
  onClose: () => void;
  onBoosted: (data: { message?: string; balance?: number }) => void;
}) => {
  const [selected, setSelected] = useState<BoostPackageId>("daily");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const option = BOOST_OPTIONS.find((item) => item.id === selected) ?? BOOST_OPTIONS[0];
  const missing = Math.max(0, option.credits - balance);

  const handleBoost = async () => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const res = await apiFetch(`${API_URL}/company/job/boost/${job.id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: selected }),
      });
      const data = await res.json();
      if (data.code === "error") {
        setError(data.message || "Đẩy tin thất bại!");
        return;
      }
      onBoosted(data);
      onClose();
    } catch {
      setError("Không kết nối được máy chủ!");
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-ink-950/50 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="boost-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-6 shadow-lift animate-scale-in dark:border-ink-700 dark:bg-ink-900">
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-50 text-warning-600 ring-1 ring-inset ring-warning-500/15 dark:bg-warning-600/15 dark:text-warning-400">
            <FaBolt className="text-base" aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800"
          >
            <FaXmark className="text-[12px]" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="boost-dialog-title"
          className="mt-4 font-display text-base font-bold text-ink-900 dark:text-white"
        >
          Đẩy tin lên TOP
        </h2>
        <p className="mt-1.5 line-clamp-2 text-[13px] text-ink-500 dark:text-ink-400">
          {job.title}
        </p>
        <p className="mt-2 text-[12.5px] font-semibold text-ink-600 dark:text-ink-300">
          Số dư ví: <span className="text-brand-700 dark:text-brand-300">{formatCredit(balance)}</span>
        </p>

        <div className="mt-4 space-y-2">
          {BOOST_OPTIONS.map((item) => {
            const active = selected === item.id;
            return (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                  active
                    ? "border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-900/25"
                    : "border-ink-200 hover:border-brand-300 dark:border-ink-700 dark:hover:border-brand-600"
                }`}
              >
                <input
                  type="radio"
                  name="boost-package"
                  value={item.id}
                  checked={active}
                  onChange={() => setSelected(item.id)}
                  className="mt-1 accent-brand-600"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-ink-900 dark:text-white">
                      {item.label}
                    </span>
                    <span className="shrink-0 text-[13px] font-extrabold text-brand-700 dark:text-brand-300">
                      {item.credits} credit
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-500 dark:text-ink-400">
                    {item.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {missing > 0 && (
          <p className="mt-3 rounded-lg bg-warning-50 px-3 py-2 text-[12px] font-medium text-warning-700 dark:bg-warning-900/25 dark:text-warning-300">
            Bạn còn thiếu {missing} credit.{" "}
            <Link href="/company-manage/wallet" className="underline">
              Nạp thêm tại Ví credit
            </Link>
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-lg bg-danger-50 px-3 py-2 text-[12px] font-medium text-danger-700 dark:bg-danger-950/40 dark:text-danger-400">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline btn-sm">
            Huỷ
          </button>
          <button
            type="button"
            onClick={handleBoost}
            disabled={pending || missing > 0}
            className="btn-primary btn-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FaBolt className="text-[11px]" aria-hidden="true" />
            {pending ? "Đang xử lý…" : `Đẩy TOP — ${option.credits} credit`}
          </button>
        </div>
      </div>
    </div>
  );
};
