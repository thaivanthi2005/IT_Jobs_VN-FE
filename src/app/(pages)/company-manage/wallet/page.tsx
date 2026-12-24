import type { Metadata } from "next";
import { Suspense } from "react";
import { ManageShell, companyNav } from "@/components/manage/ManageShell";
import { WalletClient } from "./WalletClient";

export const metadata: Metadata = {
  title: "Ví credit",
  description: "Nạp credit qua VNPay và theo dõi lịch sử giao dịch credit của công ty.",
};

export default function CompanyWalletPage() {
  return (
    <ManageShell
      title="Ví credit"
      description="Nạp credit qua VNPay để đăng tin và đẩy tin lên TOP. 1 credit = 1.000đ; ứng viên hoàn toàn miễn phí."
      nav={companyNav}
      activeHref="/company-manage/wallet"
    >
      <Suspense fallback={<div className="surface h-40 animate-pulse" />}>
        <WalletClient />
      </Suspense>
    </ManageShell>
  );
}
