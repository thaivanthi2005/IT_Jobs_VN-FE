import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormVerifyTwoFactor } from "@/components/auth/FormVerifyTwoFactor";

export const metadata: Metadata = {
  title: "Xác minh đăng nhập nhà tuyển dụng",
  description: "Nhập mã xác minh 8 chữ số đã gửi tới email để hoàn tất đăng nhập.",
};

export default async function CompanyVerifyTwoFactorPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const params = await searchParams;
  /* Next.js đã tự decode query string trong `searchParams`, nên KHÔNG gọi
     `decodeURIComponent` thêm lần nữa: email chứa `%` (hiếm nhưng hợp lệ trong
     local-part) sẽ làm decode lần hai ném URIError và sập trang. */
  const emailHint = params?.email ?? "";

  return (
    <AuthLayout
      title="Nhập mã xác minh"
      description="Một mã gồm 8 chữ số đã được gửi tới email của bạn. Nhập mã để hoàn tất đăng nhập."
      footer={
        <p className="text-center text-[12.5px] text-ink-500 dark:text-ink-400">
          Nhập nhầm email?{" "}
          <Link
            href="/company/login"
            className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            Đăng nhập lại
          </Link>
        </p>
      }
    >
      <FormVerifyTwoFactor role="company" emailHint={emailHint} />
    </AuthLayout>
  );
}
