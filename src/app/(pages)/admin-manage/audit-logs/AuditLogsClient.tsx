"use client";

import { useCallback, useEffect, useState } from "react";
import { FaClipboardList, FaRotate } from "react-icons/fa6";
import { Pagination } from "@/components/ui/Pagination";
import {
  AdminDetailRow,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminModal,
} from "@/components/admin/AdminUi";
import {
  ADMIN_AUDIT_ACTION_LABELS,
  ADMIN_AUDIT_TARGET_LABELS,
  getAdminRoleLabel,
} from "@/config/admin";
import { adminGet } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/format";
import type { AdminAuditLog } from "@/types/api";

type AuditLogsResponse = {
  logs: AdminAuditLog[];
  totalRecord: number;
  totalPage: number;
};

const ACTION_OPTIONS = Object.keys(ADMIN_AUDIT_ACTION_LABELS);
const TARGET_OPTIONS = Object.keys(ADMIN_AUDIT_TARGET_LABELS);

const shortId = (value?: string) =>
  value && value.length > 12 ? `${value.slice(0, 6)}…${value.slice(-6)}` : value || "—";

export const AuditLogsClient = () => {
  const [action, setAction] = useState("");
  const [targetType, setTargetType] = useState("");
  const [page, setPage] = useState(1);

  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [detail, setDetail] = useState<AdminAuditLog | null>(null);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    adminGet<AuditLogsResponse>("/admin/audit-logs", {
      page,
      limitItems: 20,
      action: action || undefined,
      targetType: targetType || undefined,
    })
      .then((data) => {
        if (!active) return;
        if (data.code === "error") {
          setError(data.message || "Không thể tải nhật ký thao tác!");
          setLogs([]);
          return;
        }
        setLogs(data.logs || []);
        setTotalRecord(Number(data.totalRecord) || 0);
        setTotalPage(Number(data.totalPage) || 0);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message || "Không thể tải nhật ký thao tác!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, action, targetType, reloadKey]);

  const hasFilters = Boolean(action) || Boolean(targetType);

  const resetFilters = () => {
    setAction("");
    setTargetType("");
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 dark:border-ink-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <select
              value={action}
              onChange={(event) => {
                setAction(event.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo hành động"
              className="field-select h-10 w-[220px]"
            >
              <option value="">Hành động: tất cả</option>
              {ACTION_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {ADMIN_AUDIT_ACTION_LABELS[value]}
                </option>
              ))}
            </select>
            <select
              value={targetType}
              onChange={(event) => {
                setTargetType(event.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo đối tượng"
              className="field-select h-10 w-[190px]"
            >
              <option value="">Đối tượng: tất cả</option>
              {TARGET_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {ADMIN_AUDIT_TARGET_LABELS[value]}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="btn-ghost btn-sm h-10">
                Xoá bộ lọc
              </button>
            )}
            <span className="ml-auto text-[12px] text-ink-500 dark:text-ink-400">
              {totalRecord} bản ghi
            </span>
          </div>
          <button
            type="button"
            onClick={reload}
            className="btn-outline btn-sm h-10 shrink-0"
            aria-label="Tải lại nhật ký"
          >
            <FaRotate className="text-[11px]" aria-hidden="true" />
            Tải lại
          </button>
        </div>

        {loading ? (
          <div className="p-4">
            <AdminLoading />
          </div>
        ) : error ? (
          <div className="p-4">
            <AdminError message={error} />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-4">
            <AdminEmpty>
              {hasFilters
                ? "Không có bản ghi nào phù hợp với bộ lọc."
                : "Chưa có thao tác quản trị nào được ghi nhận."}
            </AdminEmpty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50/60 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-ink-800 dark:bg-ink-950/30">
                <tr>
                  <th className="px-4 py-2.5">Thời gian</th>
                  <th className="px-4 py-2.5">Quản trị viên</th>
                  <th className="px-4 py-2.5">Hành động</th>
                  <th className="px-4 py-2.5">Đối tượng</th>
                  <th className="px-4 py-2.5">Mô tả</th>
                  <th className="px-4 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-800/30">
                    <td className="whitespace-nowrap px-4 py-3 text-[12px] text-ink-500 dark:text-ink-400">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[180px] truncate font-semibold text-ink-900 dark:text-white">
                        {log.adminEmail || log.adminId || "—"}
                      </p>
                      <p className="text-[11.5px] text-ink-400">
                        {getAdminRoleLabel(log.adminRole)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge-brand">
                        {ADMIN_AUDIT_ACTION_LABELS[log.action] || log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-800 dark:text-ink-100">
                        {ADMIN_AUDIT_TARGET_LABELS[log.targetType] || log.targetType || "—"}
                      </p>
                      {log.targetId && (
                        <p
                          className="font-mono text-[11px] text-ink-400"
                          title={log.targetId}
                        >
                          {shortId(log.targetId)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[340px] break-words text-[12.5px] text-ink-600 dark:text-ink-300">
                        {log.description || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDetail(log)}
                        className="btn-outline btn-sm"
                      >
                        Chi tiết
                      </button>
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

      <AdminModal
        open={Boolean(detail)}
        title="Chi tiết nhật ký thao tác"
        onClose={() => setDetail(null)}
        size="lg"
      >
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-[13px] text-brand-600 dark:bg-brand-900/30 dark:text-brand-300">
                <FaClipboardList aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-bold text-ink-900 dark:text-white">
                  {ADMIN_AUDIT_ACTION_LABELS[detail.action] || detail.action}
                </p>
                <p className="text-[11.5px] text-ink-400">
                  {formatDateTime(detail.createdAt)}
                </p>
              </div>
            </div>

            <dl>
              <AdminDetailRow label="Mã bản ghi">
                <span className="font-mono text-[12px]">{detail.id}</span>
              </AdminDetailRow>
              <AdminDetailRow label="Quản trị viên">
                {detail.adminEmail || "—"}
                {detail.adminRole ? ` · ${getAdminRoleLabel(detail.adminRole)}` : ""}
              </AdminDetailRow>
              <AdminDetailRow label="Mã quản trị viên">
                <span className="font-mono text-[12px]">{detail.adminId || "—"}</span>
              </AdminDetailRow>
              <AdminDetailRow label="Hành động">
                <span className="font-mono text-[12px]">{detail.action}</span>
              </AdminDetailRow>
              <AdminDetailRow label="Đối tượng">
                {ADMIN_AUDIT_TARGET_LABELS[detail.targetType] || detail.targetType || "—"}
                {detail.targetId ? (
                  <span className="ml-1 font-mono text-[12px]">({detail.targetId})</span>
                ) : null}
              </AdminDetailRow>
              <AdminDetailRow label="Mô tả">{detail.description || "—"}</AdminDetailRow>
            </dl>

            <section>
              <h3 className="mb-2 font-display text-[13.5px] font-bold text-ink-900 dark:text-white">
                Dữ liệu kèm theo
              </h3>
              <pre className="max-h-72 overflow-auto rounded-xl border border-ink-200 bg-ink-50/70 p-3.5 font-mono text-[11.5px] leading-relaxed text-ink-700 dark:border-ink-700 dark:bg-ink-950/40 dark:text-ink-200">
                {JSON.stringify(detail.metadata || {}, null, 2)}
              </pre>
            </section>
          </div>
        )}
      </AdminModal>
    </div>
  );
};
