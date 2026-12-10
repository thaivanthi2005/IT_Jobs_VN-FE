export const CURRENCY_OPTIONS = [
  { code: "USD", name: "Đô la Mỹ" },
  { code: "VND", name: "Đồng Việt Nam" },
  { code: "RUB", name: "Rúp Nga" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "Bảng Anh" },
  { code: "JPY", name: "Yên Nhật" },
  { code: "CNY", name: "Nhân dân tệ" },
  { code: "KRW", name: "Won Hàn Quốc" },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]["code"];
export const CURRENCY_STORAGE_KEY = "itjobs-currency";

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  CURRENCY_OPTIONS.some(({ code }) => code === value);

export interface ExchangeRateSnapshot {
  base: "USD";
  rates: Record<CurrencyCode, number>;
  updatedAt: string;
  nextUpdateAt: string;
  stale: boolean;
}

export const isExchangeRateSnapshot = (value: unknown): value is ExchangeRateSnapshot => {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<ExchangeRateSnapshot>;
  return data.base === "USD" && data.rates?.USD === 1 &&
    CURRENCY_OPTIONS.every(({ code }) => Number.isFinite(data.rates?.[code]) && Number(data.rates?.[code]) > 0) &&
    typeof data.updatedAt === "string" && Number.isFinite(Date.parse(data.updatedAt)) &&
    typeof data.nextUpdateAt === "string" && Number.isFinite(Date.parse(data.nextUpdateAt)) &&
    typeof data.stale === "boolean";
};
