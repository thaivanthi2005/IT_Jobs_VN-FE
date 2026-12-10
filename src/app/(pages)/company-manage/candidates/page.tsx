import type { Metadata } from "next";
import { ManageShell, companyNav } from "@/components/manage/ManageShell";
import { CandidateSearch } from "./CandidateSearch";

export const metadata: Metadata = {
  title: "Tìm ứng viên",
  description:
    "Tìm ứng viên đang cho phép nhà tuyển dụng xem hồ sơ, hoặc xem gợi ý theo tin tuyển dụng.",
};

export default function CompanyCandidatesPage() {
  return (
    <ManageShell
      title="Tìm ứng viên"
      description="Chỉ những ứng viên chủ động bật hiển thị hồ sơ mới xuất hiện tại đây."
      nav={companyNav}
      activeHref="/company-manage/candidates"
    >
      <CandidateSearch />
    </ManageShell>
  );
}
