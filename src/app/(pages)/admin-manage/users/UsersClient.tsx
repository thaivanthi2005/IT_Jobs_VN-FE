"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  FaLock,
  FaLockOpen,
  FaMagnifyingGlass,
  FaRotate,
  FaUser,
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
import { adminGet, adminSend } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/format";
import type { AdminUser } from "@/types/api";

const STATUS_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang hoạt động" },
  { value: "locked", label: "Đã khoá" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

type UsersResponse = {
  users: AdminUser[];
  totalRecord: number;
  totalPage: number;
  lockedTotal: number;
};

export const UsersClient = () => {
  const { can } = useAdminSession();
  const canManage = can(ADMIN_PERMISSIONS.ACCOUNTS_MANAGE);

  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [lockedTotal, setLockedTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detail, setDetail] = useState<AdminUser | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [lockTarget, setLockTarget] = useState<AdminUser | null>(null);
  const [lockReason, setLockReason] = useState("");
  const [unlockTarget, setUnlockTarget] = useState<AdminUser | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<UsersResponse>("/admin/users", {
      page,
      limitItems: 15,
      keyword: appliedKeyword || undefined,
      status,
    })
      .then((data) => {
        if (!active) return;
        if (data.code === "error") {
          setError(data.message || "Không thể tải danh sách ứng viên!");
          setUsers([]);
          return;
        }
        setUsers(data.users || []);
        setTotalRecord(Number(data.totalRecord) || 0);
        setTotalPage(Number(data.totalPage) || 0);
        setLockedTotal(Number(data.lockedTotal) || 0);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Không thể tải danh sách ứng viên!");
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

  const openDetail = async (user: AdminUser) => {
    setDetail(user);
    setDetailLoading(true);
    try {
      const data = await adminGet<{ user?: AdminUser }>(`/admin/users/${user.id}`);
      if (data.code === "success" && data.user) setDetail(data.user);
    } catch (err) {
      toast.error((err as Error).message || "Không thể tải chi tiết tài khoản!");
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
      const data = await adminSend<{ user?: AdminUser }>(
        `/admin/users/${lockTarget.id}/lock`,
        "PATCH",
        { reason }
      );
      if (data.code === "error") {
        toast.error(data.message || "Không thể khoá tài khoản!");
        return;
      }
      toast.success(data.message || "Đã khoá tài khoản ứng viên!");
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
      const data = await adminSend<{ user?: AdminUser }>(
        `/admin/users/${unlockTarget.id}/unlock`,
        "PATCH"
      );
      if (data.code === "error") {
        toast.error(data.message || "Không thể mở khoá tài khoản!");
        return;
      }
      toast.success(data.message || "Đã mở khoá tài khoản ứng viên!");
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
                placeholder="Tìm theo tên, email, số điện thoại…"
                aria-label="Tìm ứng viên"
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
        ) : users.length === 0 ? (
          <div className="p-4">
            <AdminEmpty>
              {appliedKeyword || status !== "all"
                ? "Không có ứng viên phù hợp với bộ lọc."
                : "Chưa có tài khoản ứng viên nào."}
            </AdminEmpty>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50/60 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-ink-800 dark:bg-ink-950/30">
                <tr>
                  <th className="px-4 py-2.5">Ứng viên</th>
                  <th className="px-4 py-2.5">Số điện thoại</th>
                  <th className="px-4 py-2.5">Trạng thái</th>
                  <th className="px-4 py-2.5">Ngày tạo</th>
                  <th className="px-4 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-[12px] font-extrabold text-brand-700 dark:bg-ink-800 dark:text-brand-300">
                          {user.avatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <FaUser className="text-[12px]" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink-900 dark:text-white">
                            {user.fullName || "(Chưa đặt tên)"}
                          </p>
                          <p className="truncate text-[11.5px] text-ink-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-600 dark:text-ink-300">
                      {user.phone || "—"}
                    </td>
                    <td className="px-4 py-3">
                      {user.locked ? (
                        <span className="badge-danger">Đã khoá</span>
                      ) : (
                        <span className="badge-success">Hoạt động</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-ink-500 dark:text-ink-400">
                      {formatDateTime(user.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(user)}
                          className="btn-outline btn-sm"
                        >
                          Chi tiết
                        </button>
                        {canManage &&
                          (user.locked ? (
                            <button
                              type="button"
                              onClick={() => setUnlockTarget(user)}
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
                                setLockTarget(user);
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

      {/* ===== Chi tiết ứng viên ===== */}
      <AdminModal
        open={Boolean(detail)}
        title="Chi tiết tài khoản ứng viên"
        onClose={() => setDetail(null)}
      >
        {detail && (
          <div>
            {detailLoading && (
              <p className="mb-3 text-[12px] text-ink-400">Đang tải thông tin mới nhất…</p>
            )}
            <dl>
              <AdminDetailRow label="Mã tài khoản">
                <span className="font-mono text-[12px]">{detail.id}</span>
              </AdminDetailRow>
              <AdminDetailRow label="Họ và tên">{detail.fullName || "—"}</AdminDetailRow>
              <AdminDetailRow label="Email">{detail.email}</AdminDetailRow>
              <AdminDetailRow label="Số điện thoại">{detail.phone || "—"}</AdminDetailRow>
              <AdminDetailRow label="Trạng thái">
                {detail.locked ? (
                  <span className="badge-danger">Đã khoá</span>
                ) : (
                  <span className="badge-success">Hoạt động</span>
                )}
              </AdminDetailRow>
              {detail.locked && (
                <>
                  <AdminDetailRow label="Lý do khoá">{detail.lockedReason || "—"}</AdminDetailRow>
                  <AdminDetailRow label="Khoá bởi">{detail.lockedBy || "—"}</AdminDetailRow>
                  <AdminDetailRow label="Khoá lúc">{formatDateTime(detail.lockedAt)}</AdminDetailRow>
                </>
              )}
              <AdminDetailRow label="Số lần đăng nhập sai">
                {detail.loginAttempts || 0}
              </AdminDetailRow>
              <AdminDetailRow label="Tạm khoá đến">
                {formatDateTime(detail.lockUntil)}
              </AdminDetailRow>
              <AdminDetailRow label="Ngày tạo">{formatDateTime(detail.createdAt)}</AdminDetailRow>
              <AdminDetailRow label="Cập nhật gần nhất">
                {formatDateTime(detail.updatedAt)}
              </AdminDetailRow>
            </dl>
          </div>
        )}
      </AdminModal>

      {/* ===== Khoá tài khoản ===== */}
      <AdminModal
        open={Boolean(lockTarget)}
        title="Khoá tài khoản ứng viên"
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
              form="admin-lock-user-form"
              disabled={submitting}
              className="btn-danger btn-sm"
            >
              {submitting ? "Đang khoá…" : "Xác nhận khoá"}
            </button>
          </>
        }
      >
        {lockTarget && (
          <form id="admin-lock-user-form" onSubmit={handleLock} className="space-y-4">
            <AdminBanner tone="warning">
              Khoá tài khoản <strong>{lockTarget.fullName || lockTarget.email}</strong> (
              {lockTarget.email}). Ứng viên sẽ bị đăng xuất ngay và không thể đăng nhập lại cho
              tới khi được mở khoá.
            </AdminBanner>
            <div>
              <label htmlFor="lock-user-reason" className="field-label">
                Lý do khoá <span className="text-danger-500">*</span>
              </label>
              <textarea
                id="lock-user-reason"
                value={lockReason}
                onChange={(event) => setLockReason(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ví dụ: Spam tin nhắn, vi phạm quy định cộng đồng…"
                className="field"
              />
            </div>
          </form>
        )}
      </AdminModal>

      {/* ===== Mở khoá tài khoản ===== */}
      <AdminModal
        open={Boolean(unlockTarget)}
        title="Mở khoá tài khoản ứng viên"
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
            Mở khoá tài khoản <strong>{unlockTarget.fullName || unlockTarget.email}</strong> (
            {unlockTarget.email})? Bộ đếm đăng nhập sai sẽ được xoá và ứng viên có thể đăng nhập
            lại bình thường.
          </AdminBanner>
        )}
      </AdminModal>
    </div>
  );
};
