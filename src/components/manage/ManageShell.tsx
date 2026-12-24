import Link from "next/link";
import type { ReactNode } from "react";
import {
  FaBriefcase,
  FaBuilding,
  FaChartLine,
  FaClipboardList,
  FaCreditCard,
  FaEnvelopeOpenText,
  FaFileLines,
  FaIdCard,
  FaUser,
  FaUsers,
  FaWallet,
} from "react-icons/fa6";
import { ADMIN_PERMISSIONS } from "@/config/admin";

export type ManageNavItem = {
  label: string;
  href: string;
  Icon: typeof FaUser;
  /** Quyền quản trị cần có để thấy mục này (chỉ dùng cho `adminNav`). */
  permission?: string;
};

export const userNav: ManageNavItem[] = [
  { label: "Thông tin cá nhân", href: "/user-manage/profile", Icon: FaUser },
  { label: "Hồ sơ tìm việc", href: "/user-manage/candidate-profile", Icon: FaIdCard },
  { label: "Công ty đề xuất", href: "/user-manage/recommended-companies", Icon: FaBriefcase },
  { label: "Lời mời tuyển dụng", href: "/user-manage/invitations", Icon: FaEnvelopeOpenText },
  { label: "CV đã gửi", href: "/user-manage/cv/list", Icon: FaFileLines },
];

export const companyNav: ManageNavItem[] = [
  { label: "Thông tin công ty", href: "/company-manage/profile", Icon: FaUser },
  { label: "Quản lý công việc", href: "/company-manage/job/list", Icon: FaBriefcase },
  { label: "Ví credit", href: "/company-manage/wallet", Icon: FaWallet },
  { label: "Tìm ứng viên", href: "/company-manage/candidates", Icon: FaUsers },
  { label: "Lời mời đã gửi", href: "/company-manage/invitations", Icon: FaEnvelopeOpenText },
  { label: "Quản lý CV", href: "/company-manage/cv/list", Icon: FaFileLines },
];

export const adminNav: ManageNavItem[] = [
  {
    label: "Tổng quan",
    href: "/admin-manage/dashboard",
    Icon: FaChartLine,
    permission: ADMIN_PERMISSIONS.DASHBOARD_VIEW,
  },
  {
    label: "Ứng viên",
    href: "/admin-manage/users",
    Icon: FaUsers,
    permission: ADMIN_PERMISSIONS.ACCOUNTS_READ,
  },
  {
    label: "Nhà tuyển dụng",
    href: "/admin-manage/companies",
    Icon: FaBuilding,
    permission: ADMIN_PERMISSIONS.ACCOUNTS_READ,
  },
  {
    label: "Tin tuyển dụng",
    href: "/admin-manage/jobs",
    Icon: FaBriefcase,
    permission: ADMIN_PERMISSIONS.JOBS_READ,
  },
  {
    label: "Đơn nạp credit",
    href: "/admin-manage/orders",
    Icon: FaCreditCard,
    permission: ADMIN_PERMISSIONS.ORDERS_READ,
  },
  {
    label: "Sổ cái credit",
    href: "/admin-manage/credits",
    Icon: FaWallet,
    permission: ADMIN_PERMISSIONS.CREDITS_READ,
  },
  {
    label: "Nhật ký thao tác",
    href: "/admin-manage/audit-logs",
    Icon: FaClipboardList,
    permission: ADMIN_PERMISSIONS.AUDIT_READ,
  },
];

export const ManageShell = ({
  title,
  description,
  nav,
  activeHref,
  action,
  children,
}: {
  title: string;
  description?: string;
  nav: ManageNavItem[];
  activeHref: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <div className="bg-ink-50/50 py-8 dark:bg-ink-950/40 sm:py-12">
    <div className="container-page">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="heading-md">{title}</h1>
          {description && <p className="text-body mt-1.5">{description}</p>}
        </div>
        {action}
      </div>

      <div className="grid gap-6 lg:grid-cols-[248px_1fr]">
        <nav aria-label="Điều hướng quản lý" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-1 scrollbar-none lg:flex-col lg:overflow-visible lg:pb-0">
            {nav.map(({ label, href, Icon }) => {
              const isActive = activeHref.startsWith(href);
              return (
                <li key={href} className="shrink-0 lg:w-full">
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-[13px] font-semibold transition-colors duration-200 ${
                      isActive
                        ? "bg-brand-600 text-white shadow-soft"
                        : "border border-ink-200 bg-white text-ink-600 hover:border-brand-300 hover:text-brand-700 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-300 dark:hover:border-brand-600 dark:hover:text-brand-300"
                    }`}
                  >
                    <Icon className="text-[12px]" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  </div>
);
