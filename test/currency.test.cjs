const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

const load = (file) => {
  const source = ts.transpileModule(readFileSync(resolve(__dirname, "..", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports });
  return exports;
};
const { getSalaryDisplay, formatSalary } = load("src/lib/format.ts");
const { isExchangeRateSnapshot, isCurrencyCode } = load("src/lib/currency.ts");
const rates = Object.freeze({ USD: 1, VND: 25000, RUB: 100, EUR: 0.9, GBP: 0.8, JPY: 150, CNY: 7, KRW: 1300 });

test("USD to VND shows a converted main salary and the exact employer salary", () => {
  const result = getSalaryDisplay(1000, 2000, "USD", "VND", rates);
  assert.equal(result.main, "≈ 25.000.000 – 50.000.000 VND");
  assert.equal(result.original, "1.000 – 2.000 USD");
  assert.equal(result.converted, true);
});

test("RUB to VND uses a cross rate from one snapshot, without changing the source", () => {
  const salary = Object.freeze({ min: 100000.25, max: 150000.75, currency: "RUB" });
  const result = getSalaryDisplay(salary.min, salary.max, salary.currency, "VND", rates);
  assert.equal(result.main, "≈ 25.000.063 – 37.500.188 VND");
  assert.equal(result.original, "100.000,25 – 150.000,75 RUB");
  const usd = getSalaryDisplay(salary.min, salary.max, salary.currency, "USD", rates);
  assert.equal(usd.main, "≈ 1.000 – 1.500,01 USD");
  assert.equal(salary.min, 100000.25);
  assert.equal(rates.RUB, 100);
});

test("selecting the original currency displays one exact line without approximate conversion", () => {
  const result = getSalaryDisplay(100000.25, 150000.75, "RUB", "RUB", rates);
  assert.equal(result.main, "100.000,25 – 150.000,75 RUB");
  assert.equal(result.original, null);
  assert.equal(result.converted, false);
});

test("negotiable and open-ended salary ranges stay meaningful after conversion", () => {
  assert.equal(getSalaryDisplay(0, 0, "RUB", "VND").main, "Thương lượng");
  assert.equal(getSalaryDisplay(0, 0, "RUB", "VND").unavailable, false);
  assert.equal(getSalaryDisplay(1000, 0, "USD", "VND", rates).main, "≈ Từ 25.000.000 VND");
  assert.equal(getSalaryDisplay(0, 2000, "USD", "VND", rates).main, "≈ Đến 50.000.000 VND");
  assert.equal(getSalaryDisplay(1000, 1000, "USD", "VND", rates).main, "≈ 25.000.000 VND");
  assert.equal(formatSalary(1000, 2000), "1.000 – 2.000 USD");
});

test("missing, invalid or overflowing rates preserve the original currency and amount", () => {
  for (const invalid of [undefined, {}, { ...rates, RUB: 0 }, { ...rates, VND: -1 }, { ...rates, VND: Infinity }, { ...rates, VND: NaN }, { ...rates, RUB: Number.MIN_VALUE }]) {
    const result = getSalaryDisplay(100000, 150000, "RUB", "VND", invalid);
    assert.equal(result.main, "100.000 – 150.000 RUB");
    assert.equal(result.original, null);
    assert.equal(result.unavailable, true);
  }
});

test("rate snapshots require supported positive rates, a USD base and real timestamps", () => {
  const snapshot = { base: "USD", rates, updatedAt: "2026-12-10T00:00:00.000Z", nextUpdateAt: "2026-12-11T00:00:00.000Z", stale: false };
  assert.equal(isExchangeRateSnapshot(snapshot), true);
  for (const invalid of [null, {}, { ...snapshot, base: "RUB" }, { ...snapshot, rates: { ...rates, USD: 2 } }, { ...snapshot, rates: { ...rates, RUB: 0 } }, { ...snapshot, updatedAt: "invalid" }]) {
    assert.equal(isExchangeRateSnapshot(invalid), false);
  }
  assert.equal(isCurrencyCode("RUB"), true);
  assert.equal(isCurrencyCode("invalid"), false);
});
