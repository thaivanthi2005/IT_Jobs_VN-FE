"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { FaArrowRightFromBracket, FaHouse, FaShieldHalved } from "react-icons/fa6";
import { ManageShell, adminNav } from "@/components/manage/ManageShell";
import { useAdminSession } from "@/components/admin/AdminSessionProvider";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";

export const AdminShell = ({
  title,
  description,
  activeHref,
  action,
  children,
}: {
  title: string;
  description?: string;
  activeHref: string;
  action?: ReactNode;
  children: ReactNode;
}) => {
  const { admin, loading, can } = useAdminSession();
  const [loggingOut, setLoggingOut] = useState(false);

  const nav = adminNav.filter((item) => !item.permission || can(item.permission));

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiFetch(`${API_URL}/admin/logout`, { method: "POST" });
    } catch {
      /* kể cả khi API lỗi mạng, cookie hết hạn sẽ bị middleware/BE chặn */
    } finally {
      window.location.assign("/admin/login");
    }
  };

  return (
    <div className="min-h-screen bg-ink-50/50 dark:bg-ink-950/40">
      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/95 backdrop-blur dark:border-ink-800 dark:bg-ink-950/90">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Link href="/admin-manage/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-[13px] font-extrabold text-white shadow-soft">
              IT
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-ink-900 dark:text-white">
              ITJobs
            </span>
            <span className="badge-brand hidden sm:inline-flex">
              <FaShieldHalved className="text-[9px]" aria-hidden="true" />
              Quản trị
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {admin && (
              <div className="hidden text-right md:block">
                <p className="max-w-[180px] truncate text-[12.5px] font-bold text-ink-900 dark:text-white">
                  {admin.fullName}
                </p>
                <p className="max-w-[220px] truncate text-[11px] text-ink-400">
                  {admin.roleLabel} · {admin.email}
                </p>
              </div>
            )}
            <Link href="/" className="btn-ghost btn-sm" title="Về trang chủ">
              <FaHouse className="text-[11px]" aria-hidden="true" />
              <span className="hidden sm:inline">Trang chủ</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="btn-outline btn-sm disabled:opacity-60"
            >
              <FaArrowRightFromBracket className="text-[11px]" aria-hidden="true" />
              {loggingOut ? "Đang thoát…" : "Đăng xuất"}
            </button>
          </div>
        </div>
      </header>

      <ManageShell
        title={title}
        description={description}
        nav={nav}
        activeHref={activeHref}
        action={action}
      >
        {loading || !admin ? (
          <div className="space-y-4">
            <div className="skeleton h-24 w-full rounded-lg" />
            <div className="skeleton h-64 w-full rounded-lg" />
          </div>
        ) : (
          children
        )}
      </ManageShell>
    </div>
  );
};
