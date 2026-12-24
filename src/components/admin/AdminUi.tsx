"use client";

import { useEffect, type ReactNode } from "react";
import { FaCircleExclamation, FaXmark } from "react-icons/fa6";

export const AdminModal = ({
  open,
  title,
  onClose,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    size === "lg" ? "max-w-3xl" : size === "sm" ? "max-w-md" : "max-w-xl";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 pt-10 backdrop-blur-sm sm:pt-16"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full ${widthClass} rounded-2xl border border-ink-200 bg-white shadow-lift dark:border-ink-700 dark:bg-ink-900`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-4 dark:border-ink-800">
          <h2 className="font-display text-[16px] font-bold text-ink-900 dark:text-white">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800 dark:hover:text-ink-200"
          >
            <FaXmark className="text-[14px]" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 px-5 py-4 dark:border-ink-800">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminLoading = ({ rows = 4 }: { rows?: number }) => (
  <div className="space-y-2" aria-busy="true" aria-label="Đang tải dữ liệu">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="skeleton h-14 w-full rounded-lg" />
    ))}
  </div>
);

export const AdminEmpty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-dashed border-ink-200 px-4 py-8 text-center text-[13px] text-ink-500 dark:border-ink-700 dark:text-ink-400">
    {children}
  </p>
);

export const AdminError = ({ message }: { message: string }) => (
  <div
    role="alert"
    className="flex items-start gap-2.5 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-[12.5px] font-medium text-danger-700 dark:border-danger-800 dark:bg-danger-950/40 dark:text-danger-400"
  >
    <FaCircleExclamation className="mt-0.5 shrink-0 text-[12px]" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

export const AdminDetailRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-0.5 border-b border-ink-100 py-2 last:border-0 dark:border-ink-800 sm:flex-row sm:items-baseline sm:gap-4">
    <dt className="w-44 shrink-0 text-[12px] font-semibold text-ink-400">{label}</dt>
    <dd className="min-w-0 break-words text-[13px] text-ink-800 dark:text-ink-100">
      {children}
    </dd>
  </div>
);

export const AdminBanner = ({
  tone = "brand",
  children,
}: {
  tone?: "brand" | "warning" | "danger";
  children: ReactNode;
}) => {
  const toneClass =
    tone === "warning"
      ? "border-warning-200 bg-warning-50 text-warning-700 dark:border-warning-700 dark:bg-warning-600/15 dark:text-warning-400"
      : tone === "danger"
      ? "border-danger-200 bg-danger-50 text-danger-700 dark:border-danger-800 dark:bg-danger-950/40 dark:text-danger-400"
      : "border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-900/30 dark:text-brand-200";
  return (
    <div className={`rounded-xl border px-4 py-3 text-[12.5px] leading-relaxed ${toneClass}`}>
      {children}
    </div>
  );
};
