import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { UsersClient } from "./UsersClient";

export const metadata: Metadata = {
  title: "Quản lý ứng viên",
  description: "Tra cứu, khoá và mở khoá tài khoản ứng viên.",
  robots: { index: false, follow: false },
};

export default function AdminUsersPage() {
  return (
    <AdminShell
      title="Quản lý ứng viên"
      description="Tra cứu, khoá và mở khoá tài khoản ứng viên. Khoá tài khoản sẽ thu hồi ngay mọi phiên đăng nhập đang mở."
      activeHref="/admin-manage/users"
    >
      <UsersClient />
    </AdminShell>
  );
}
