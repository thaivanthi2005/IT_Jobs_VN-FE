import type { Metadata } from "next";
import Link from "next/link";
import {
  FaArrowLeft,
  FaCircleCheck,
  FaEnvelope,
  FaLock,
  FaShieldHalved,
} from "react-icons/fa6";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description:
    "Thông tin về dữ liệu ITJobs xử lý, mục đích sử dụng và các biện pháp bảo vệ tài khoản, hồ sơ ứng tuyển.",
};

const protections = [
  "Kết nối HTTPS cho website và API khi sử dụng môi trường production.",
  "Mật khẩu được băm trước khi lưu; phiên đăng nhập dùng cookie HttpOnly và Secure trong production.",
  "Xác thực dữ liệu đầu vào, lọc nội dung nguy hiểm và giới hạn tần suất request.",
  "Đăng nhập có bước xác minh OTP email khi tính năng MFA được bật.",
];

export default function SecurityPolicyPage() {
  return (
    <main className="bg-ink-50/50 py-10 dark:bg-ink-950/40 sm:py-14">
      <div className="container-page">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-[13px] font-semibold text-ink-500 transition-colors hover:text-brand-600 dark:text-ink-400"
        >
          <FaArrowLeft className="text-[10px]" aria-hidden="true" />
          Về trang chủ
        </Link>

        <article className="mx-auto max-w-4xl">
          <header className="surface overflow-hidden p-6 sm:p-10">
            <span className="eyebrow">
              <FaShieldHalved className="text-[10px]" aria-hidden="true" />
              Bảo mật & quyền riêng tư
            </span>
            <h1 className="mt-5 heading-lg">Chính sách bảo mật ITJobs</h1>
            <p className="mt-4 max-w-2xl text-body">
              Trang này giải thích những dữ liệu ITJobs xử lý khi bạn sử dụng nền tảng,
              cách dữ liệu được dùng trong quy trình tuyển dụng và các biện pháp bảo vệ
              đang được áp dụng.
            </p>
            <p className="mt-4 text-[12px] text-ink-400 dark:text-ink-500">
              Phiên bản 1.0 · Cập nhật lần cuối: 09/12/2026
            </p>
          </header>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <section className="surface p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                  <FaLock aria-hidden="true" />
                </span>
                <h2 className="font-display text-lg font-bold text-ink-900 dark:text-white">
                  Dữ liệu được xử lý
                </h2>
              </div>
              <p className="mt-4 text-body">
                Tùy tính năng bạn sử dụng, hệ thống có thể xử lý họ tên, email, số điện
                thoại, thông tin hồ sơ, thông tin công ty, tin tuyển dụng và CV bạn gửi.
                Dữ liệu kỹ thuật cần thiết như thời điểm request và địa chỉ IP có thể
                được xử lý để bảo vệ dịch vụ và điều tra sự cố.
              </p>
            </section>

            <section className="surface p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-400">
                  <FaCircleCheck aria-hidden="true" />
                </span>
                <h2 className="font-display text-lg font-bold text-ink-900 dark:text-white">
                  Mục đích sử dụng
                </h2>
              </div>
              <ul className="mt-4 space-y-3 text-body">
                <li>• Tạo và bảo vệ tài khoản.</li>
                <li>• Hiển thị việc làm, hồ sơ công ty và kết quả tìm kiếm.</li>
                <li>• Chuyển CV đến nhà tuyển dụng của công việc bạn ứng tuyển.</li>
                <li>• Gửi email xác minh, khôi phục tài khoản và thông báo cần thiết.</li>
              </ul>
            </section>
          </div>

          <section className="surface mt-6 p-6 sm:p-8">
            <h2 className="heading-md text-2xl">Ai có thể truy cập dữ liệu?</h2>
            <div className="mt-5 space-y-4 text-body">
              <p>
                Thông tin công khai của công ty và tin tuyển dụng có thể được hiển thị cho
                khách truy cập. CV và thông tin ứng tuyển được sử dụng trong phạm vi quy
                trình tuyển dụng liên quan; nhà tuyển dụng chỉ nên truy cập hồ sơ phục vụ
                công việc của họ và không được sử dụng cho mục đích trái phép.
              </p>
              <p>
                ITJobs sử dụng các nhà cung cấp hạ tầng cần thiết như MongoDB Atlas,
                Cloudinary, dịch vụ email và Cloudflare. Các nhà cung cấp này xử lý dữ liệu
                theo cấu hình dịch vụ tương ứng để vận hành nền tảng.
              </p>
            </div>
          </section>

          <section className="surface mt-6 p-6 sm:p-8">
            <h2 className="heading-md text-2xl">Biện pháp bảo vệ</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {protections.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 rounded-lg border border-ink-200 bg-ink-50/60 p-4 text-[13px] leading-relaxed text-ink-600 dark:border-ink-700 dark:bg-ink-900/40 dark:text-ink-300"
                >
                  <FaCircleCheck className="mt-1 shrink-0 text-success-600" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[13px] leading-relaxed text-ink-500 dark:text-ink-400">
              Không có hệ thống trực tuyến nào an toàn tuyệt đối. Khi phát hiện hoạt động
              đáng ngờ, hãy đăng xuất khỏi thiết bị dùng chung và liên hệ với ITJobs để
              được kiểm tra.
            </p>
          </section>

          <section className="surface mt-6 p-6 sm:p-8">
            <h2 className="heading-md text-2xl">Lưu trữ và yêu cầu hỗ trợ</h2>
            <div className="mt-5 space-y-4 text-body">
              <p>
                Dữ liệu được lưu trong thời gian cần thiết để cung cấp tính năng, duy trì
                an toàn và xử lý nghĩa vụ liên quan. Thời hạn cụ thể có thể phụ thuộc vào
                loại dữ liệu và trạng thái tài khoản.
              </p>
              <p>
                Bạn có thể yêu cầu kiểm tra, cập nhật hoặc xóa thông tin cá nhân trong
                phạm vi pháp luật và khả năng vận hành của dịch vụ.
              </p>
              <a
                href="mailto:hello@itjobs.vn?subject=Y%C3%AAu%20c%E1%BA%A7u%20v%E1%BB%81%20b%E1%BA%A3o%20m%E1%BA%ADt%20v%C3%A0%20d%E1%BB%AF%20li%E1%BB%87u"
                className="btn-outline inline-flex"
              >
                <FaEnvelope className="text-[11px]" aria-hidden="true" />
                Liên hệ về dữ liệu
              </a>
            </div>
          </section>

          <p className="mt-6 text-center text-[12px] text-ink-400 dark:text-ink-500">
            Chính sách có thể được cập nhật khi tính năng hoặc yêu cầu vận hành thay đổi.
          </p>
        </article>
      </div>
    </main>
  );
}
