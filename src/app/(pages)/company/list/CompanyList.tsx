"use client";

import { useCallback, useEffect, useState } from "react";
import { FaMagnifyingGlass, FaRotateRight } from "react-icons/fa6";
import { CardCompanyItem, CardCompanySkeleton } from "@/components/cards/CardCompanyItem";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/States";
import { RevealGroup } from "@/components/ui/RevealGroup";
import { API_URL, cityList } from "@/config/variable";
import type { CompanyCard } from "@/types/api";

const PAGE_SIZE = 9;

type Applied = { keyword: string; city: string; hasJobs: boolean };

const emptyApplied: Applied = { keyword: "", city: "", hasJobs: false };

export const CompanyList = () => {
  const [companyList, setCompanyList] = useState<CompanyCard[]>([]);
  const [page, setPage] = useState(1);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [city, setCity] = useState("");
  const [hasJobs, setHasJobs] = useState(false);
  const [applied, setApplied] = useState<Applied>(emptyApplied);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const query = new URLSearchParams({ limitItems: `${PAGE_SIZE}`, page: `${page}` });
    if (applied.keyword) query.set("keyword", applied.keyword);
    if (applied.city) query.set("city", applied.city);
    if (applied.hasJobs) query.set("hasJobs", "true");

    fetch(`${API_URL}/company/list?${query.toString()}`, { signal: controller.signal })
      .then((res) => res.json())
      .then(
        (data: { code?: string; message?: string; companyList?: CompanyCard[]; totalPage?: number }) => {
          if (data?.code === "success") {
            setCompanyList(data.companyList || []);
            setTotalPage(Number(data.totalPage) || 0);
          } else {
            setError(data?.message || "Không tải được danh sách công ty!");
          }
        }
      )
      .catch(() => {
        if (!controller.signal.aborted) setError("Không kết nối được máy chủ!");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [page, applied, reloadKey]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setApplied({ keyword: keyword.trim(), city, hasJobs });
    setReloadKey((value) => value + 1);
  };


  return (
    <>
      <form onSubmit={submit} className="surface mb-6 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_220px_auto]">
          <div>
            <label htmlFor="company-keyword" className="field-label">
              Tên công ty
            </label>
            <div className="relative">
              <FaMagnifyingGlass
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400"
                aria-hidden="true"
              />
              <input
                id="company-keyword"
                className="field h-11 pl-9"
                value={keyword}
                maxLength={100}
                placeholder="Tìm theo tên công ty"
                onChange={(event) => setKeyword(event.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="company-city" className="field-label">
              Thành phố
            </label>
            <select
              id="company-city"
              className="field h-11"
              value={city}
              onChange={(event) => setCity(event.target.value)}
            >
              <option value="">Tất cả thành phố</option>
              {cityList.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-ink-200 px-3 text-[12.5px] font-medium text-ink-600 dark:border-ink-700 dark:text-ink-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                checked={hasJobs}
                onChange={(event) => setHasJobs(event.target.checked)}
              />
              Có tin tuyển dụng
            </label>
            <button type="submit" className="btn-primary h-11 shrink-0">
              Tìm
            </button>
          </div>
        </div>
      </form>

      {error ? (
        <EmptyState
          title="Không tải được danh sách công ty"
          description={error}
          action={
            <button type="button" onClick={reload} className="btn-primary">
              <FaRotateRight aria-hidden="true" /> Thử lại
            </button>
          }
        />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <CardCompanySkeleton key={index} />
          ))}
        </div>
      ) : companyList.length === 0 ? (
        <EmptyState
          title="Chưa có công ty phù hợp"
          description="Thử xoá bớt bộ lọc hoặc tìm với từ khoá khác."
          action={
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setKeyword("");
                setCity("");
                setHasJobs(false);
                setApplied(emptyApplied);
                setPage(1);
                setReloadKey((value) => value + 1);
              }}
            >
              Xoá bộ lọc
            </button>
          }
        />
      ) : (
        <>
          <RevealGroup step={60} effect="reveal-lift" className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {companyList.map((company) => (
              <CardCompanyItem key={company.id} item={company} />
            ))}
          </RevealGroup>
          <Pagination page={page} totalPage={totalPage} onChange={setPage} />
        </>
      )}
    </>
  );
};
