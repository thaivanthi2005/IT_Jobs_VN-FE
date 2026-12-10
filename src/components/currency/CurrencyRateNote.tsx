"use client";

import { useCurrency } from "./CurrencyProvider";

export const CurrencyRateNote = () => {
  const { snapshot } = useCurrency();
  const updatedAt = snapshot ? new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(snapshot.updatedAt)) : null;
  return (
    <p className="pb-5 text-center text-[11px] leading-relaxed text-ink-500 sm:text-left dark:text-ink-400">
      Lương quy đổi theo tỷ giá tham khảo từ{" "}
      <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-brand-600 dark:hover:text-brand-400">
        ExchangeRate-API
      </a>
      {updatedAt && ` · Cập nhật ${updatedAt} (giờ Việt Nam)`}
      {snapshot?.stale && " · Đang dùng tỷ giá gần nhất"}.
    </p>
  );
};
