"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FaArrowRight,
  FaBriefcase,
  FaLocationDot,
  FaRotateRight,
  FaUserTie,
  FaUsers,
} from "react-icons/fa6";
import { LogoBox } from "@/components/ui/LogoBox";
import { EmptyState } from "@/components/ui/States";
import { Pagination } from "@/components/ui/Pagination";
import { Salary } from "@/components/currency/Salary";
import { InviteCandidateDialog } from "@/components/manage/InviteCandidateDialog";
import {
  API_URL,
  getPositionLabel,
  getWorkingFormLabel,
  positionList,
  workingFormList,
} from "@/config/variable";
import type { CandidateCard, City, CompanyJobOption } from "@/types/api";

type Filters = {
  keyword: string;
  technologies: string;
  position: string;
  workingForm: string;
  city: string;
  minYears: string;
  maxYears: string;
};

const emptyFilters: Filters = {
  keyword: "",
  technologies: "",
  position: "",
  workingForm: "",
  city: "",
  minYears: "",
  maxYears: "",
};

const CandidateCardView = ({
  item,
  onInvite,
}: {
  item: CandidateCard;
  onInvite: () => void;
}) => (
  <li className="surface flex h-full flex-col p-5">
    <div className="flex items-start gap-3.5">
      <LogoBox src={item.avatar} name={item.displayName} size="md" />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-1 font-display text-[15px] font-bold text-ink-900 dark:text-white">
          {item.displayName || "Ứng viên"}
        </h3>
        <p className="mt-1 line-clamp-1 text-[13px] text-ink-600 dark:text-ink-300">
          {item.headline || "Chưa cập nhật chức danh"}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-500 dark:text-ink-400">
          <span className="inline-flex items-center gap-1">
            <FaUserTie aria-hidden="true" />
            {getPositionLabel(item.position)}
          </span>
          <span className="inline-flex items-center gap-1">
            <FaLocationDot aria-hidden="true" />
            {item.cityName || "Toàn quốc"}
          </span>
        </div>
      </div>
    </div>

    {item.reason && (
      <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-[12px] font-medium text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">
        {item.reason}
      </p>
    )}

    <div className="mt-3 flex flex-wrap gap-1.5">
      {(item.matchedSkills || item.technologies).slice(0, 6).map((skill) => (
        <span key={skill} className="chip">
          {skill}
        </span>
      ))}
    </div>

    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-500 dark:text-ink-400">
      <span className="inline-flex items-center gap-1.5">
        <FaBriefcase aria-hidden="true" />
        {getWorkingFormLabel(item.workingForm)}
      </span>
      <span>{item.yearsExperience} năm kinh nghiệm</span>
      {(item.expectedSalaryMin > 0 || item.expectedSalaryMax > 0) && (
        <span className="font-semibold text-success-600 dark:text-success-500">
          <Salary
            min={item.expectedSalaryMin}
            max={item.expectedSalaryMax}
            currency={item.expectedSalaryCurrency}
          />
        </span>
      )}
    </div>

    <div className="mt-auto flex flex-wrap justify-end gap-2 pt-4">
      <Link href={`/company-manage/candidates/${item.id}`} className="btn-outline btn-sm">
        Xem hồ sơ
        <FaArrowRight className="text-[10px]" aria-hidden="true" />
      </Link>
      <button type="button" onClick={onInvite} className="btn-primary btn-sm">
        Mời ứng tuyển
      </button>
    </div>
  </li>
);

export const CandidateSearch = () => {
  const [mode, setMode] = useState<"search" | "recommended">("search");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(emptyFilters);
  const [cities, setCities] = useState<City[]>([]);
  const [jobs, setJobs] = useState<CompanyJobOption[]>([]);
  const [jobId, setJobId] = useState("");
  const [candidates, setCandidates] = useState<CandidateCard[]>([]);
  const [page, setPage] = useState(1);
  const [totalPage, setTotalPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [inviteTarget, setInviteTarget] = useState<{ id: string; name: string } | null>(null);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetch(`${API_URL}/city/list`, { signal: controller.signal }).then((res) => res.json()),
      fetch(`${API_URL}/company/job/options`, {
        credentials: "include",
        cache: "no-store",
        signal: controller.signal,
      }).then((res) => res.json()),
    ])
      .then(([cityData, jobData]) => {
        if (cityData?.code === "success" && Array.isArray(cityData.cityList)) {
          setCities(cityData.cityList as City[]);
        }
        if (jobData?.code === "success" && Array.isArray(jobData.jobs)) {
          setJobs(jobData.jobs as CompanyJobOption[]);
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const query = new URLSearchParams({ page: `${page}` });
    let endpoint = "";

    if (mode === "recommended") {
      if (!jobId) {
        setCandidates([]);
        setTotalPage(0);
        setLoading(false);
        return () => controller.abort();
      }
      query.set("jobId", jobId);
      query.set("limitItems", "6");
      endpoint = `${API_URL}/company/candidates/recommended?${query.toString()}`;
    } else {
      query.set("limitItems", "9");
      for (const [key, value] of Object.entries(appliedFilters)) {
        if (value.trim()) query.set(key, value.trim());
      }
      endpoint = `${API_URL}/company/candidates?${query.toString()}`;
    }

    fetch(endpoint, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { code?: string; message?: string; candidates?: CandidateCard[]; totalPage?: number }) => {
        if (data?.code === "success") {
          setCandidates(data.candidates || []);
          setTotalPage(Number(data.totalPage) || 0);
        } else {
          setError(data?.message || "Không thể tải danh sách ứng viên!");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Không kết nối được máy chủ!");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [mode, jobId, appliedFilters, page, reloadKey]);

  const setFilter = (key: keyof Filters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const applySearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
    setReloadKey((value) => value + 1);
  };


  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setMode("search");
            setPage(1);
          }}
          aria-pressed={mode === "search"}
          className={mode === "search" ? "btn-primary btn-sm" : "btn-outline btn-sm"}
        >
          <FaUsers aria-hidden="true" /> Tìm theo bộ lọc
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("recommended");
            setPage(1);
          }}
          aria-pressed={mode === "recommended"}
          className={mode === "recommended" ? "btn-primary btn-sm" : "btn-outline btn-sm"}
        >
          <FaBriefcase aria-hidden="true" /> Đề xuất theo công việc
        </button>
      </div>

      {mode === "search" ? (
        <form onSubmit={applySearch} className="surface p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label htmlFor="candidate-keyword" className="field-label">
                Từ khoá
              </label>
              <input
                id="candidate-keyword"
                className="field h-11"
                value={filters.keyword}
                maxLength={100}
                placeholder="Chức danh, kỹ năng, tên ứng viên"
                onChange={(event) => setFilter("keyword", event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="candidate-technologies" className="field-label">
                Kỹ năng / công nghệ
              </label>
              <input
                id="candidate-technologies"
                className="field h-11"
                value={filters.technologies}
                placeholder="React, Node.js"
                onChange={(event) => setFilter("technologies", event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="candidate-position" className="field-label">
                Cấp bậc
              </label>
              <select
                id="candidate-position"
                className="field h-11"
                value={filters.position}
                onChange={(event) => setFilter("position", event.target.value)}
              >
                <option value="">Tất cả</option>
                {positionList.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="candidate-city" className="field-label">
                Thành phố
              </label>
              <select
                id="candidate-city"
                className="field h-11"
                value={filters.city}
                onChange={(event) => setFilter("city", event.target.value)}
              >
                <option value="">Tất cả</option>
                {cities.map((city) => (
                  <option key={city._id} value={city._id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="candidate-working-form" className="field-label">
                Hình thức làm việc
              </label>
              <select
                id="candidate-working-form"
                className="field h-11"
                value={filters.workingForm}
                onChange={(event) => setFilter("workingForm", event.target.value)}
              >
                <option value="">Tất cả</option>
                {workingFormList.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="candidate-min-years" className="field-label">
                  KN từ
                </label>
                <input
                  id="candidate-min-years"
                  type="number"
                  min={0}
                  max={60}
                  className="field h-11"
                  value={filters.minYears}
                  onChange={(event) => setFilter("minYears", event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="candidate-max-years" className="field-label">
                  đến
                </label>
                <input
                  id="candidate-max-years"
                  type="number"
                  min={0}
                  max={60}
                  className="field h-11"
                  value={filters.maxYears}
                  onChange={(event) => setFilter("maxYears", event.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => {
                setFilters(emptyFilters);
                setAppliedFilters(emptyFilters);
                setPage(1);
                setReloadKey((value) => value + 1);
              }}
            >
              Xoá bộ lọc
            </button>
            <button type="submit" className="btn-primary btn-sm">
              Tìm ứng viên
            </button>
          </div>
        </form>
      ) : (
        <div className="surface p-5">
          <label htmlFor="recommend-job" className="field-label">
            Chọn công việc của công ty bạn
          </label>
          <select
            id="recommend-job"
            className="field h-11 sm:max-w-md"
            value={jobId}
            onChange={(event) => {
              setJobId(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Chọn công việc để xem đề xuất</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[11.5px] text-ink-400">
            Đề xuất dựa trên kỹ năng trùng với tin tuyển dụng; cấp bậc và hình thức làm việc là tiêu
            chí phụ.
          </p>
        </div>
      )}

      {error ? (
        <div className="mt-6">
          <EmptyState
            icon={<FaUsers />}
            title="Không tải được danh sách ứng viên"
            description={error}
            action={
              <button type="button" onClick={reload} className="btn-primary">
                <FaRotateRight aria-hidden="true" /> Thử lại
              </button>
            }
          />
        </div>
      ) : loading ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="surface h-[230px] animate-pulse" />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<FaUsers />}
            title={
              mode === "recommended" && !jobId
                ? "Chọn một công việc để xem đề xuất"
                : "Chưa tìm thấy ứng viên phù hợp"
            }
            description={
              mode === "recommended" && !jobId
                ? "Hệ thống sẽ gợi ý ứng viên có kỹ năng trùng với tin tuyển dụng bạn chọn."
                : "Chỉ những ứng viên đã bật “Cho phép nhà tuyển dụng tìm thấy” mới xuất hiện. Thử nới lỏng bộ lọc."
            }
          />
        </div>
      ) : (
        <>
          <ul className="mt-6 grid gap-4 lg:grid-cols-2">
            {candidates.map((candidate) => (
              <CandidateCardView
                key={candidate.id}
                item={candidate}
                onInvite={() =>
                  setInviteTarget({
                    id: candidate.id,
                    name: candidate.displayName || "ứng viên",
                  })
                }
              />
            ))}
          </ul>
          <Pagination page={page} totalPage={totalPage} onChange={setPage} />
        </>
      )}

      {inviteTarget && (
        <InviteCandidateDialog
          open={Boolean(inviteTarget)}
          candidateId={inviteTarget.id}
          candidateName={inviteTarget.name}
          onClose={() => setInviteTarget(null)}
        />
      )}
    </>
  );
};

