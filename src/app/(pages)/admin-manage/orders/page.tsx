import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersClient } from "./OrdersClient";

export const metadata: Metadata = {
  title: "Đơn nạp credit & đối soát VNPay",
  description: "Tra cứu đơn nạp credit, đối soát giao dịch VNPay và xử lý đơn đang chờ.",
  robots: { index: false, follow: false },
};

export default function AdminOrdersPage() {
  return (
    <AdminShell
      title="Đơn nạp credit & đối soát VNPay"
      description="Tra cứu toàn bộ đơn nạp credit của nhà tuyển dụng, đối soát từng đơn hoặc hàng loạt đơn đang chờ với VNPay (QueryDR)."
      activeHref="/admin-manage/orders"
    >
      <OrdersClient />
    </AdminShell>
  );
}
