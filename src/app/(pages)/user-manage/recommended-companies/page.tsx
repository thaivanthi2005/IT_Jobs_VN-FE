import type { Metadata } from "next";
import { ManageShell, userNav } from "@/components/manage/ManageShell";
import { RecommendedCompanies } from "./RecommendedCompanies";

export const metadata: Metadata = {
  title: "Công ty đề xuất",
  description: "Công ty đang tuyển vị trí phù hợp với hồ sơ tìm việc của bạn.",
};

export default function RecommendedCompaniesPage() {
  return (
    <ManageShell
      title="Công ty đề xuất"
      description="Gợi ý dựa trên kỹ năng trong hồ sơ tìm việc của bạn — không phải danh sách quảng cáo."
      nav={userNav}
      activeHref="/user-manage/recommended-companies"
    >
      <RecommendedCompanies />
    </ManageShell>
  );
}
