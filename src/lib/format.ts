import type { CurrencyCode, ExchangeRateSnapshot } from "./currency";

export const formatSalary = (
  min: number,
  max: number,
  currency: CurrencyCode = "USD",
  maximumFractionDigits = 2,
) => {
  if (!min && !max) return "Thương lượng";
  const fmt = (value: number) => Number(value).toLocaleString("vi-VN", { maximumFractionDigits });
  if (!max) return `Từ ${fmt(min)} ${currency}`;
  if (!min) return `Đến ${fmt(max)} ${currency}`;
  if (min === max) return `${fmt(min)} ${currency}`;
  return `${fmt(min)} – ${fmt(max)} ${currency}`;
};

export const getSalaryDisplay = (
  min: number,
  max: number,
  sourceCurrency: CurrencyCode,
  targetCurrency: CurrencyCode,
  rates?: ExchangeRateSnapshot["rates"],
) => {
  const original = formatSalary(min, max, sourceCurrency);
  if ((!min && !max) || sourceCurrency === targetCurrency) {
    return { main: original, original: null, converted: false, unavailable: false };
  }

  const sourceRate = rates?.[sourceCurrency];
  const targetRate = rates?.[targetCurrency];
  if (!sourceRate || !targetRate || sourceRate <= 0 || targetRate <= 0 || !Number.isFinite(sourceRate) || !Number.isFinite(targetRate)) {
    return { main: original, original: null, converted: false, unavailable: true };
  }

  // Always calculate from the original salary with the same USD-based snapshot.
  const convertedMin = min / sourceRate * targetRate;
  const convertedMax = max / sourceRate * targetRate;
  if (![convertedMin, convertedMax].every((value) => Number.isFinite(value) && value >= 0)) {
    return { main: original, original: null, converted: false, unavailable: true };
  }
  const digits = ["VND", "JPY", "KRW"].includes(targetCurrency) ? 0 : 2;
  return {
    main: `≈ ${formatSalary(convertedMin, convertedMax, targetCurrency, digits)}`,
    original,
    converted: true,
    unavailable: false,
  };
};
