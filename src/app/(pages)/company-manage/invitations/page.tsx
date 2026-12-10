import type { Metadata } from "next";
import { ManageShell, companyNav } from "@/components/manage/ManageShell";
import { SentInvitations } from "./SentInvitations";

export const metadata: Metadata = {
  title: "Lời mời đã gửi",
  description: "Theo dõi lời mời ứng tuyển công ty đã gửi cho ứng viên.",
};

export default function CompanyInvitationsPage() {
  return (
    <ManageShell
      title="Lời mời đã gửi"
      description="Theo dõi phản hồi của ứng viên và rút lời mời còn đang chờ."
      nav={companyNav}
      activeHref="/company-manage/invitations"
    >
      <SentInvitations />
    </ManageShell>
  );
}
