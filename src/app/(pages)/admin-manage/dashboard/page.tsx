import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { DashboardClient } from "./DashboardClient";

export const metadata: Metadata = {
  title: "Tổng quan quản trị",
  description: "Doanh thu nạp credit, tình trạng tài khoản, tin tuyển dụng và hoạt động gần đây.",
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return (
    <AdminShell
      title="Tổng quan quản trị"
      description="Doanh thu nạp credit, tình trạng tài khoản, tin tuyển dụng và hoạt động gần đây."
      activeHref="/admin-manage/dashboard"
    >
      <DashboardClient />
    </AdminShell>
  );
}
