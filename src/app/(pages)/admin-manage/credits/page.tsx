import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { CreditsClient } from "./CreditsClient";

export const metadata: Metadata = {
  title: "Sổ cái credit & cộng credit thủ công",
  description: "Tra cứu toàn bộ giao dịch credit của nhà tuyển dụng và cộng credit thủ công.",
  robots: { index: false, follow: false },
};

export default function AdminCreditsPage() {
  return (
    <AdminShell
      title="Sổ cái credit"
      description="Tra cứu toàn bộ biến động credit của nhà tuyển dụng và cộng credit thủ công (có lý do, chống trùng, ghi nhật ký thao tác)."
      activeHref="/admin-manage/credits"
    >
      <CreditsClient />
    </AdminShell>
  );
}
