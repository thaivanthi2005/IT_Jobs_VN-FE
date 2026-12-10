import type { Metadata } from "next";
import { ManageShell, userNav } from "@/components/manage/ManageShell";
import { InvitationInbox } from "./InvitationInbox";

export const metadata: Metadata = {
  title: "Lời mời tuyển dụng",
  description: "Xem, chấp nhận hoặc từ chối lời mời ứng tuyển từ nhà tuyển dụng.",
};

export default function UserInvitationsPage() {
  return (
    <ManageShell
      title="Lời mời tuyển dụng"
      description="Nhà tuyển dụng mời bạn ứng tuyển vào một công việc cụ thể. Chấp nhận lời mời không tự gửi CV của bạn."
      nav={userNav}
      activeHref="/user-manage/invitations"
    >
      <InvitationInbox />
    </ManageShell>
  );
}
