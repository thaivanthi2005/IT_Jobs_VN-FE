"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Hiển thị Header/Footer của site công khai, trừ khu vực quản trị
 * (`/admin-manage`, `/admin/login`) vì nơi đó có thanh điều hướng riêng.
 */
export const SiteChrome = ({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) => {
  const pathname = usePathname();
  const isAdminArea = Boolean(
    pathname?.startsWith("/admin-manage") || pathname?.startsWith("/admin/login")
  );

  if (isAdminArea) {
    return (
      <main id="main-content" className="w-full flex-1">
        {children}
      </main>
    );
  }

  return (
    <>
      {header}
      <main id="main-content" className="w-full flex-1">
        {children}
      </main>
      {footer}
    </>
  );
};
