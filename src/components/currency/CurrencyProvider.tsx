"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { API_URL } from "@/config/variable";
import {
  CURRENCY_STORAGE_KEY, isCurrencyCode, isExchangeRateSnapshot,
  type CurrencyCode, type ExchangeRateSnapshot,
} from "@/lib/currency";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (value: CurrencyCode) => void;
  snapshot: ExchangeRateSnapshot | null;
  loading: boolean;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export const CurrencyProvider = ({ children, initialCurrency = "USD" }: {
  children: React.ReactNode;
  initialCurrency?: CurrencyCode;
}) => {
  const [currency, setCurrentCurrency] = useState<CurrencyCode>(initialCurrency);
  const [snapshot, setSnapshot] = useState<ExchangeRateSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const setCurrency = useCallback((value: CurrencyCode) => {
    if (!isCurrencyCode(value)) return;
    setCurrentCurrency(value);
    try { window.localStorage.setItem(CURRENCY_STORAGE_KEY, value); } catch { /* storage may be blocked */ }
    try {
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${CURRENCY_STORAGE_KEY}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    } catch { /* the preference still works for this visit */ }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (isCurrencyCode(saved)) setCurrentCurrency(saved);
    } catch { /* use the server preference when storage is blocked */ }
    const onStorage = (event: StorageEvent) => {
      if (event.key === CURRENCY_STORAGE_KEY && isCurrencyCode(event.newValue)) {
        setCurrentCurrency(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let stopped = false;
    let pending = false;
    let nextRefreshAt = 0;
    const refresh = async () => {
      if (pending || Date.now() < nextRefreshAt) return;
      pending = true;
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/currency/rates`, { signal: controller.signal });
        if (!response.ok) throw new Error("Exchange rates unavailable");
        const data: unknown = await response.json();
        if (!isExchangeRateSnapshot(data)) throw new Error("Invalid exchange rates");
        if (stopped) return;
        setSnapshot(data);
        nextRefreshAt = Math.max(Date.now() + 5 * 60_000, Math.min(Date.parse(data.nextUpdateAt), Date.now() + 86_400_000));
      } catch {
        if (stopped) return;
        setSnapshot((previous) => previous ? { ...previous, stale: true } : null);
        nextRefreshAt = Date.now() + 5 * 60_000;
      } finally {
        pending = false;
        if (!stopped) setLoading(false);
      }
    };
    void refresh();
    const interval = window.setInterval(() => { void refresh(); }, 60_000);
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => {
      stopped = true;
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const value = useMemo(() => ({ currency, setCurrency, snapshot, loading }), [currency, setCurrency, snapshot, loading]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency requires CurrencyProvider");
  return context;
};
