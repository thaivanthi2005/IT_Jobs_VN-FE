import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { AuditLogsClient } from "./AuditLogsClient";

export const metadata: Metadata = {
  title: "Nhật ký thao tác quản trị",
  description: "Tra cứu lịch sử thao tác của quản trị viên trên hệ thống.",
  robots: { index: false, follow: false },
};

export default function AdminAuditLogsPage() {
  return (
    <AdminShell
      title="Nhật ký thao tác quản trị"
      description="Toàn bộ thao tác nhạy cảm của quản trị viên (khoá/mở khoá tài khoản, gỡ/khôi phục tin, đối soát đơn nạp, cộng credit thủ công) được ghi lại tại đây."
      activeHref="/admin-manage/audit-logs"
    >
      <AuditLogsClient />
    </AdminShell>
  );
}
