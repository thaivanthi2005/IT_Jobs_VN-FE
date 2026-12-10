"use client";

import { isCurrencyCode, type CurrencyCode } from "@/lib/currency";
import { getSalaryDisplay } from "@/lib/format";
import { useCurrency } from "./CurrencyProvider";

export const Salary = ({ min, max, currency: sourceCurrency = "USD", className = "" }: {
  min: number;
  max: number;
  currency?: CurrencyCode;
  className?: string;
}) => {
  const { currency, snapshot, loading } = useCurrency();
  const source = isCurrencyCode(sourceCurrency) ? sourceCurrency : "USD";
  const display = getSalaryDisplay(min, max, source, currency, snapshot?.rates);
  return (
    <span className={`inline-block min-w-0 max-w-full ${className}`}>
      <span className="block tabular-nums">{display.main}</span>
      {display.original && (
        <span className="mt-1 block font-sans text-[11px] font-medium leading-relaxed text-ink-500 dark:text-ink-400">
          Lương gốc: {display.original}
        </span>
      )}
      {display.unavailable && (
        <span className="mt-1 block font-sans text-[11px] font-medium leading-relaxed text-ink-500 dark:text-ink-400">
          {loading ? "Đang lấy tỷ giá…" : `Chưa thể quy đổi sang ${currency}`}
        </span>
      )}
    </span>
  );
};
