import type { Metadata } from "next";
import { ManageShell, companyNav } from "@/components/manage/ManageShell";
import { CandidateDetailView } from "./CandidateDetailView";

export const metadata: Metadata = {
  title: "Hồ sơ ứng viên",
  description: "Xem hồ sơ tìm việc công khai của ứng viên.",
};

export default async function CandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ManageShell
      title="Hồ sơ ứng viên"
      description="Thông tin ứng viên tự nguyện chia sẻ với nhà tuyển dụng."
      nav={companyNav}
      activeHref="/company-manage/candidates"
    >
      <CandidateDetailView id={id} />
    </ManageShell>
  );
}
