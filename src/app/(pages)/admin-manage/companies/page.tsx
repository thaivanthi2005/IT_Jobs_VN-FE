import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { CompaniesClient } from "./CompaniesClient";

export const metadata: Metadata = {
  title: "Quản lý nhà tuyển dụng",
  description: "Tra cứu tài khoản nhà tuyển dụng, số dư ví credit và khoá/mở khoá tài khoản.",
  robots: { index: false, follow: false },
};

export default function AdminCompaniesPage() {
  return (
    <AdminShell
      title="Quản lý nhà tuyển dụng"
      description="Tra cứu tài khoản nhà tuyển dụng, số dư ví credit, số tin đã đăng và khoá/mở khoá tài khoản."
      activeHref="/admin-manage/companies"
    >
      <CompaniesClient />
    </AdminShell>
  );
}
