"use client";

import { FaCoins } from "react-icons/fa6";
import { CURRENCY_OPTIONS, isCurrencyCode } from "@/lib/currency";
import { useCurrency } from "./CurrencyProvider";

export const CurrencySelector = () => {
  const { currency, setCurrency } = useCurrency();
  return (
    <label className="relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-ink-200 bg-white pl-2.5 text-ink-700 transition-colors hover:border-brand-300 dark:border-ink-700 dark:bg-ink-950 dark:text-ink-200">
      <FaCoins className="hidden text-[12px] text-brand-600 sm:block dark:text-brand-400" aria-hidden="true" />
      <span className="sr-only">Tiền tệ hiển thị lương</span>
      <select
        value={currency}
        onChange={(event) => { if (isCurrencyCode(event.target.value)) setCurrency(event.target.value); }}
        aria-label="Tiền tệ hiển thị lương"
        title="Chọn loại tiền để quy đổi mức lương"
        className="h-full w-[65px] cursor-pointer rounded-xl bg-transparent pr-1 text-[12px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:[color-scheme:dark]"
      >
        {CURRENCY_OPTIONS.map(({ code, name }) => (
          <option key={code} value={code} title={name}>{code}</option>
        ))}
      </select>
    </label>
  );
};
