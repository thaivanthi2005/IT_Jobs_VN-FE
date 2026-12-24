"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { adminGet } from "@/lib/admin-api";
import type { AdminInfo } from "@/types/api";

type AdminSessionValue = {
  admin: AdminInfo | null;
  loading: boolean;
  can: (permission: string) => boolean;
  refresh: () => void;
};

const AdminSessionContext = createContext<AdminSessionValue>({
  admin: null,
  loading: true,
  can: () => false,
  refresh: () => undefined,
});

export const useAdminSession = () => useContext(AdminSessionContext);

export const AdminSessionProvider = ({ children }: { children: ReactNode }) => {
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    adminGet<{ infoAdmin?: AdminInfo }>("/admin/me")
      .then((data) => {
        if (!active) return;
        if (data.code === "success" && data.infoAdmin) {
          setAdmin(data.infoAdmin);
        } else {
          throw new Error(data.message || "Phiên đăng nhập không hợp lệ!");
        }
      })
      .catch(() => {
        if (!active) return;
        setAdmin(null);
        window.location.assign("/admin/login");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const value = useMemo<AdminSessionValue>(
    () => ({
      admin,
      loading,
      can: (permission: string) => Boolean(admin?.permissions?.includes(permission)),
      refresh,
    }),
    [admin, loading, refresh]
  );

  return <AdminSessionContext.Provider value={value}>{children}</AdminSessionContext.Provider>;
};
