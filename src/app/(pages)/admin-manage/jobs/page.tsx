import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { JobsClient } from "./JobsClient";

export const metadata: Metadata = {
  title: "Kiểm duyệt tin tuyển dụng",
  description: "Tra cứu, gỡ tin vi phạm và khôi phục tin tuyển dụng.",
  robots: { index: false, follow: false },
};

export default function AdminJobsPage() {
  return (
    <AdminShell
      title="Kiểm duyệt tin tuyển dụng"
      description="Tra cứu toàn bộ tin tuyển dụng, gỡ tin vi phạm (không hoàn credit) và khôi phục tin do quản trị viên đã gỡ nếu còn hạn."
      activeHref="/admin-manage/jobs"
    >
      <JobsClient />
    </AdminShell>
  );
}
