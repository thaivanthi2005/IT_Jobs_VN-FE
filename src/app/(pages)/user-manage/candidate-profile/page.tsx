import type { Metadata } from "next";
import { ManageShell, userNav } from "@/components/manage/ManageShell";
import { CandidateProfileForm } from "./CandidateProfileForm";

export const metadata: Metadata = {
  title: "Hồ sơ tìm việc",
  description:
    "Tạo hồ sơ tìm việc riêng và quyết định có cho nhà tuyển dụng tìm thấy hay không.",
};

export default function CandidateProfilePage() {
  return (
    <ManageShell
      title="Hồ sơ tìm việc"
      description="Hồ sơ này tách biệt với CV ứng tuyển. Chỉ khi bạn bật hiển thị, nhà tuyển dụng mới tìm thấy."
      nav={userNav}
      activeHref="/user-manage/candidate-profile"
    >
      <CandidateProfileForm />
    </ManageShell>
  );
}
