"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Toaster, toast } from "sonner";
import { FaCircleInfo, FaEye, FaEyeSlash } from "react-icons/fa6";
import { API_URL, positionList, workingFormList } from "@/config/variable";
import { CURRENCY_OPTIONS, type CurrencyCode } from "@/lib/currency";
import { apiFetch } from "@/lib/api-fetch";
import type { CandidateProfileDto, City } from "@/types/api";

const MISSING_LABELS: Record<string, string> = {
  headline: "Chức danh mong muốn",
  technologies: "Kỹ năng/công nghệ",
  position: "Cấp bậc",
  workingForm: "Hình thức làm việc",
  yearsExperience: "Số năm kinh nghiệm",
};

type ProfileFormState = {
  headline: string;
  summary: string;
  technologies: string;
  position: string;
  yearsExperience: string;
  city: string;
  workingForm: string;
  expectedSalaryMin: string;
  expectedSalaryMax: string;
  expectedSalaryCurrency: CurrencyCode;
  isDiscoverable: boolean;
};

const emptyForm: ProfileFormState = {
  headline: "",
  summary: "",
  technologies: "",
  position: "",
  yearsExperience: "0",
  city: "",
  workingForm: "",
  expectedSalaryMin: "",
  expectedSalaryMax: "",
  expectedSalaryCurrency: "USD",
  isDiscoverable: false,
};

const fromProfile = (profile: CandidateProfileDto): ProfileFormState => ({
  headline: profile.headline || "",
  summary: profile.summary || "",
  technologies: (profile.technologies || []).join(", "),
  position: profile.position || "",
  yearsExperience: `${profile.yearsExperience ?? 0}`,
  city: profile.city || "",
  workingForm: profile.workingForm || "",
  expectedSalaryMin: profile.expectedSalaryMin ? `${profile.expectedSalaryMin}` : "",
  expectedSalaryMax: profile.expectedSalaryMax ? `${profile.expectedSalaryMax}` : "",
  expectedSalaryCurrency: profile.expectedSalaryCurrency || "USD",
  isDiscoverable: profile.isDiscoverable === true,
});

export const CandidateProfileForm = () => {
  const [form, setForm] = useState<ProfileFormState>(emptyForm);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetch(`${API_URL}/user/candidate-profile`, {
        credentials: "include",
        cache: "no-store",
        signal: controller.signal,
      }).then((res) => res.json()),
      fetch(`${API_URL}/city/list`, { signal: controller.signal }).then((res) => res.json()),
    ])
      .then(([profileData, cityData]) => {
        if (profileData?.code === "success" && profileData.profile) {
          setForm(fromProfile(profileData.profile as CandidateProfileDto));
        }
        if (Array.isArray(profileData?.missingFields)) {
          setMissingFields(profileData.missingFields);
        }
        if (cityData?.code === "success" && Array.isArray(cityData.cityList)) {
          setCities(cityData.cityList as City[]);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) toast.error("Không tải được hồ sơ tìm việc!");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const setField = <K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const technologiesPreview = useMemo(
    () =>
      form.technologies
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    [form.technologies]
  );

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const nextErrors: Record<string, string> = {};
    if (form.headline.length > 120) nextErrors.headline = "Chức danh tối đa 120 ký tự!";
    if (form.summary.length > 2000) nextErrors.summary = "Giới thiệu tối đa 2000 ký tự!";
    if (technologiesPreview.length > 20) nextErrors.technologies = "Tối đa 20 kỹ năng!";
    const min = Number(form.expectedSalaryMin);
    const max = Number(form.expectedSalaryMax);
    if (form.expectedSalaryMin && min < 0) nextErrors.expectedSalaryMin = "Không được âm!";
    if (form.expectedSalaryMax && max < 0) nextErrors.expectedSalaryMax = "Không được âm!";
    if (min > 0 && max > 0 && min > max) {
      nextErrors.expectedSalaryMax = "Lương tối đa phải lớn hơn hoặc bằng tối thiểu!";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      headline: form.headline.trim(),
      summary: form.summary.trim(),
      technologies: technologiesPreview,
      position: form.position,
      yearsExperience: Number(form.yearsExperience) || 0,
      city: form.city,
      workingForm: form.workingForm,
      expectedSalaryMin: Number(form.expectedSalaryMin) || 0,
      expectedSalaryMax: Number(form.expectedSalaryMax) || 0,
      expectedSalaryCurrency: form.expectedSalaryCurrency,
      isDiscoverable: form.isDiscoverable,
    };

    setPending(true);
    try {
      const res = await apiFetch(`${API_URL}/user/candidate-profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.code === "error") {
        toast.error(data.message || "Không thể lưu hồ sơ!");
        if (Array.isArray(data.missingFields)) {
          setMissingFields(data.missingFields);
          setForm((prev) => ({ ...prev, isDiscoverable: false }));
        }
        return;
      }

      toast.success(data.message || "Đã lưu hồ sơ!");
      if (data.profile) {
        setForm(fromProfile(data.profile as CandidateProfileDto));
      }
      setMissingFields(Array.isArray(data.missingFields) ? data.missingFields : []);
    } catch {
      toast.error("Không kết nối được máy chủ. Dữ liệu bạn nhập vẫn được giữ nguyên.");
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return <div className="surface h-[420px] animate-pulse" />;
  }


  return (
    <>
      <Toaster richColors position="top-right" />
      <form onSubmit={submit} className="surface p-6 sm:p-8" noValidate>
        <div
          className={`mb-6 flex items-start gap-3 rounded-xl border p-4 ${
            form.isDiscoverable
              ? "border-success-200 bg-success-50/60 dark:border-success-500/30 dark:bg-success-500/10"
              : "border-ink-200 bg-ink-50/70 dark:border-ink-700 dark:bg-ink-900/60"
          }`}
        >
          <span className="mt-0.5 text-lg text-brand-600 dark:text-brand-300" aria-hidden="true">
            {form.isDiscoverable ? <FaEye /> : <FaEyeSlash />}
          </span>
          <div className="min-w-0">
            <p className="font-display text-[13.5px] font-bold text-ink-900 dark:text-white">
              {form.isDiscoverable
                ? "Nhà tuyển dụng có thể tìm thấy hồ sơ này"
                : "Hồ sơ đang ẩn với nhà tuyển dụng"}
            </p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500 dark:text-ink-400">
              Hồ sơ này không phải CV ứng tuyển. Nhà tuyển dụng chỉ thấy thông tin nghề nghiệp,
              không thấy email, số điện thoại hay CV của bạn.
            </p>
            {missingFields.length > 0 && (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-danger-600">
                <FaCircleInfo aria-hidden="true" />
                Để bật hiển thị, cần bổ sung:{" "}
                {missingFields.map((field) => MISSING_LABELS[field] || field).join(", ")}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="headline" className="field-label">
              Chức danh mong muốn <span className="text-danger-500">*</span>
            </label>
            <input
              id="headline"
              name="headline"
              className={`field h-11 ${errors.headline ? "border-danger-500" : ""}`}
              value={form.headline}
              maxLength={120}
              placeholder="Ví dụ: Frontend Developer (React)"
              onChange={(event) => setField("headline", event.target.value)}
              aria-invalid={Boolean(errors.headline)}
            />
            {errors.headline && (
              <p className="mt-1.5 text-[12px] font-medium text-danger-600">{errors.headline}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="summary" className="field-label">
              Giới thiệu bản thân
            </label>
            <textarea
              id="summary"
              name="summary"
              className={`field min-h-[130px] ${errors.summary ? "border-danger-500" : ""}`}
              value={form.summary}
              maxLength={2000}
              placeholder="Mô tả ngắn về kinh nghiệm, thế mạnh và điều bạn đang tìm kiếm."
              onChange={(event) => setField("summary", event.target.value)}
            />
            <p className="mt-1.5 text-[11.5px] text-ink-400">
              {form.summary.length}/2000 ký tự · văn bản thuần
            </p>
            {errors.summary && (
              <p className="mt-1.5 text-[12px] font-medium text-danger-600">{errors.summary}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="technologies" className="field-label">
              Kỹ năng / công nghệ <span className="text-danger-500">*</span>
            </label>
            <input
              id="technologies"
              name="technologies"
              className={`field h-11 ${errors.technologies ? "border-danger-500" : ""}`}
              value={form.technologies}
              placeholder="React, Node.js, MongoDB"
              onChange={(event) => setField("technologies", event.target.value)}
            />
            <p className="mt-1.5 text-[11.5px] text-ink-400">
              Phân tách bằng dấu phẩy, tối đa 20 mục. Kỹ năng được dùng để gợi ý việc làm phù hợp.
            </p>
            {errors.technologies && (
              <p className="mt-1.5 text-[12px] font-medium text-danger-600">
                {errors.technologies}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="position" className="field-label">
              Cấp bậc <span className="text-danger-500">*</span>
            </label>
            <select
              id="position"
              name="position"
              className="field h-11"
              value={form.position}
              onChange={(event) => setField("position", event.target.value)}
            >
              <option value="">Chọn cấp bậc</option>
              {positionList.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="yearsExperience" className="field-label">
              Số năm kinh nghiệm <span className="text-danger-500">*</span>
            </label>
            <input
              id="yearsExperience"
              name="yearsExperience"
              type="number"
              min={0}
              max={60}
              step="0.5"
              className="field h-11"
              value={form.yearsExperience}
              onChange={(event) => setField("yearsExperience", event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="city" className="field-label">
              Thành phố
            </label>
            <select
              id="city"
              name="city"
              className="field h-11"
              value={form.city}
              onChange={(event) => setField("city", event.target.value)}
            >
              <option value="">Toàn quốc / không chọn</option>
              {cities.map((city) => (
                <option key={city._id} value={city._id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="workingForm" className="field-label">
              Hình thức làm việc <span className="text-danger-500">*</span>
            </label>
            <select
              id="workingForm"
              name="workingForm"
              className="field h-11"
              value={form.workingForm}
              onChange={(event) => setField("workingForm", event.target.value)}
            >
              <option value="">Chọn hình thức</option>
              {workingFormList.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="mt-6 rounded-xl border border-ink-200 p-4 dark:border-ink-700">
          <legend className="px-1.5 text-[12.5px] font-bold text-ink-700 dark:text-ink-200">
            Mức lương mong muốn (không bắt buộc)
          </legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="expectedSalaryMin" className="field-label">
                Tối thiểu
              </label>
              <input
                id="expectedSalaryMin"
                type="number"
                min={0}
                className={`field h-11 ${errors.expectedSalaryMin ? "border-danger-500" : ""}`}
                value={form.expectedSalaryMin}
                placeholder="0"
                onChange={(event) => setField("expectedSalaryMin", event.target.value)}
              />
              {errors.expectedSalaryMin && (
                <p className="mt-1.5 text-[12px] font-medium text-danger-600">
                  {errors.expectedSalaryMin}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="expectedSalaryMax" className="field-label">
                Tối đa
              </label>
              <input
                id="expectedSalaryMax"
                type="number"
                min={0}
                className={`field h-11 ${errors.expectedSalaryMax ? "border-danger-500" : ""}`}
                value={form.expectedSalaryMax}
                placeholder="0"
                onChange={(event) => setField("expectedSalaryMax", event.target.value)}
              />
              {errors.expectedSalaryMax && (
                <p className="mt-1.5 text-[12px] font-medium text-danger-600">
                  {errors.expectedSalaryMax}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="expectedSalaryCurrency" className="field-label">
                Loại tiền
              </label>
              <select
                id="expectedSalaryCurrency"
                className="field h-11"
                value={form.expectedSalaryCurrency}
                onChange={(event) =>
                  setField("expectedSalaryCurrency", event.target.value as CurrencyCode)
                }
              >
                {CURRENCY_OPTIONS.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} — {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-ink-400">
            Số tiền được lưu đúng loại tiền bạn chọn và không bị quy đổi. Hệ thống chưa lọc theo
            mức lương để tránh so sánh sai giữa các loại tiền.
          </p>
        </fieldset>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-ink-200 p-4 dark:border-ink-700">
          <input
            id="isDiscoverable"
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
            checked={form.isDiscoverable}
            onChange={(event) => setField("isDiscoverable", event.target.checked)}
          />
          <label htmlFor="isDiscoverable" className="text-[13px] leading-relaxed">
            <span className="font-semibold text-ink-900 dark:text-white">
              Cho phép nhà tuyển dụng tìm thấy hồ sơ của tôi
            </span>
            <span className="mt-0.5 block text-ink-500 dark:text-ink-400">
              Bạn có thể tắt bất cứ lúc nào. Khi tắt, hồ sơ biến mất khỏi tìm kiếm và đề xuất ngay
              lập tức.
            </span>
          </label>
        </div>

        <div className="mt-7 flex flex-col gap-3 border-t border-ink-100 pt-6 dark:border-ink-800 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/user-manage/recommended-companies"
            className="text-[13px] font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            Xem công ty đề xuất cho hồ sơ này →
          </Link>
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? "Đang lưu…" : "Lưu hồ sơ"}
          </button>
        </div>
      </form>
    </>
  );
};

