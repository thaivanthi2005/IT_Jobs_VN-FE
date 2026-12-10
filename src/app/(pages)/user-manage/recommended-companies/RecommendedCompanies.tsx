"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaArrowRight, FaBuilding, FaLocationDot, FaRotateRight } from "react-icons/fa6";
import { LogoBox } from "@/components/ui/LogoBox";
import { EmptyState } from "@/components/ui/States";
import { Pagination } from "@/components/ui/Pagination";
import { API_URL } from "@/config/variable";
import type { RecommendedCompany } from "@/types/api";

type Payload = {
  code?: string;
  message?: string;
  needsProfile?: boolean;
  missingFields?: string[];
  companies?: RecommendedCompany[];
  explore?: RecommendedCompany[];
  page?: number;
  totalPage?: number;
  totalRecord?: number;
};

const MISSING_LABELS: Record<string, string> = {
  headline: "chức danh mong muốn",
  technologies: "kỹ năng/công nghệ",
  position: "cấp bậc",
  workingForm: "hình thức làm việc",
  yearsExperience: "số năm kinh nghiệm",
};

const CompanyCard = ({ item }: { item: RecommendedCompany }) => (
  <Link
    href={`/company/detail/${item.id}`}
    className="surface-interactive group flex h-full flex-col p-5"
  >
    <div className="flex items-start gap-3.5">
      <LogoBox src={item.logo} name={item.companyName} size="md" />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-1 font-display text-[15px] font-bold text-ink-900 transition-colors group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
          {item.companyName}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-500 dark:text-ink-400">
          <FaLocationDot aria-hidden="true" />
          {item.cityName || "Toàn quốc"}
        </p>
      </div>
      <span className="badge-brand shrink-0">{item.totalJob} việc</span>
    </div>

    <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-[12.5px] font-medium text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">
      {item.reason}
    </p>
    {item.matchedSkills.length > 0 && (
      <div className="mt-3 flex flex-wrap gap-1.5">
        {item.matchedSkills.slice(0, 6).map((skill) => (
          <span key={skill} className="chip">
            {skill}
          </span>
        ))}
      </div>
    )}

    <div className="mt-auto flex items-center justify-end pt-4 text-[12px] font-semibold text-brand-700 dark:text-brand-300">
      Xem công ty
      <FaArrowRight className="ml-1.5 text-[10px]" aria-hidden="true" />
    </div>
  </Link>
);

const ExploreList = ({ items }: { items: RecommendedCompany[] }) => (
  <section className="surface mt-6 p-5">
    <h2 className="font-display text-[15px] font-bold text-ink-900 dark:text-white">
      Khám phá công ty đang tuyển
    </h2>
    <p className="mt-1 text-[12.5px] text-ink-500 dark:text-ink-400">
      Đây là danh sách chung, chưa dựa trên hồ sơ cá nhân của bạn.
    </p>
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/company/detail/${item.id}`}
            className="flex items-center gap-3 rounded-xl border border-ink-100 p-3 transition-colors hover:border-brand-300 dark:border-ink-800 dark:hover:border-brand-600"
          >
            <LogoBox src={item.logo} name={item.companyName} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-ink-900 dark:text-white">
                {item.companyName}
              </span>
              <span className="block text-[11.5px] text-ink-500 dark:text-ink-400">
                {item.cityName || "Toàn quốc"} · {item.totalJob} việc làm
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export const RecommendedCompanies = () => {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`${API_URL}/user/recommended-companies?page=${page}&limitItems=6`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: Payload) => setPayload(data))
      .catch(() => {
        if (!controller.signal.aborted) setPayload({ code: "error" });
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [page, reloadKey]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="surface h-[190px] animate-pulse" />
        ))}
      </div>
    );
  }

  if (!payload || payload.code === "error") {
    return (
      <EmptyState
        icon={<FaBuilding />}
        title="Không tải được đề xuất"
        description="Vui lòng thử lại sau ít phút."
        action={
          <button type="button" onClick={load} className="btn-primary">
            <FaRotateRight aria-hidden="true" /> Thử lại
          </button>
        }
      />
    );
  }

  const companies = payload.companies || [];
  const explore = payload.explore || [];

  if (payload.needsProfile) {
    return (
      <>
        <EmptyState
          icon={<FaBuilding />}
          title="Hồ sơ chưa đủ dữ liệu để gợi ý"
          description={`Bổ sung ${(payload.missingFields || [])
            .map((field) => MISSING_LABELS[field] || field)
            .join(", ")} để nhận đề xuất công ty phù hợp.`}
          action={
            <Link href="/user-manage/candidate-profile" className="btn-primary">
              Bổ sung hồ sơ
            </Link>
          }
        />
        {explore.length > 0 && <ExploreList items={explore} />}
      </>
    );
  }

  if (companies.length === 0) {
    return (
      <EmptyState
        icon={<FaBuilding />}
        title="Chưa có công ty phù hợp"
        description="Chưa có tin tuyển dụng trùng kỹ năng trong hồ sơ. Hãy bổ sung thêm kỹ năng hoặc quay lại sau."
        action={
          <Link href="/user-manage/candidate-profile" className="btn-primary">
            Cập nhật hồ sơ
          </Link>
        }
      />
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {companies.map((item) => (
          <CompanyCard key={item.id} item={item} />
        ))}
      </div>
      <Pagination page={payload.page || page} totalPage={payload.totalPage} onChange={setPage} />
    </>
  );
};

