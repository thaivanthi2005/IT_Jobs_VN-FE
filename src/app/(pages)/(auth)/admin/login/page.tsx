import type { Metadata } from "next";
import Link from "next/link";
import { FaArrowLeft, FaShieldHalved } from "react-icons/fa6";
import { FormAdminLogin } from "@/components/auth/FormAdminLogin";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị",
  description: "Khu vực đăng nhập dành riêng cho quản trị viên ITJobs.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-700 via-brand-800 to-ink-950 px-4 py-10">
      <div className="w-full max-w-[440px]">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-2 text-[13px] font-semibold text-brand-100/85 transition-colors hover:text-white"
        >
          <FaArrowLeft className="text-[10px]" aria-hidden="true" />
          Về trang chủ
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white p-6 shadow-lift dark:bg-ink-900 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft">
              <FaShieldHalved className="text-[16px]" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[15px] font-extrabold tracking-tight text-ink-900 dark:text-white">
                ITJobs Admin
              </p>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-400">
                Khu vực quản trị hệ thống
              </p>
            </div>
          </div>

          <h1 className="mt-6 font-display text-[24px] font-extrabold tracking-tight text-ink-900 dark:text-white">
            Đăng nhập quản trị
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500 dark:text-ink-400">
            Dành riêng cho quản trị viên, kiểm duyệt viên và kế toán. Mọi thao tác nhạy cảm đều
            được ghi nhật ký.
          </p>

          <div className="mt-5">
            <FormAdminLogin />
          </div>

          <p className="mt-5 text-center text-[12px] leading-relaxed text-ink-400">
            Bạn là ứng viên hoặc nhà tuyển dụng?{" "}
            <Link href="/user/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
              Đăng nhập ứng viên
            </Link>{" "}
            ·{" "}
            <Link href="/company/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
              Nhà tuyển dụng
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
