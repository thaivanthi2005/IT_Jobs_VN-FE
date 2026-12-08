import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ForgotPasswordFlow } from "@/components/auth/ForgotPasswordFlow";

export const metadata: Metadata = {
  title: "Quên mật khẩu nhà tuyển dụng",
  description: "Đặt lại mật khẩu tài khoản doanh nghiệp bằng mã xác thực gửi qua email.",
};

export default function CompanyForgotPasswordPage() {
  return (
    <AuthLayout
      title="Quên mật khẩu"
      description="Nhập email đã đăng ký, chúng tôi sẽ gửi mã xác thực để bạn đặt lại mật khẩu."
      footer={
        <p className="text-center text-[12.5px] text-ink-500 dark:text-ink-400">
          Nhớ ra rồi?{" "}
          <Link
            href="/company/login"
            className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            Đăng nhập
          </Link>
        </p>
      }
    >
      <ForgotPasswordFlow role="company" />
    </AuthLayout>
  );
}
