"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FaArrowLeft, FaBriefcase, FaLocationDot, FaUserTie } from "react-icons/fa6";
import { LogoBox } from "@/components/ui/LogoBox";
import { EmptyState } from "@/components/ui/States";
import { Salary } from "@/components/currency/Salary";
import { InviteCandidateDialog } from "@/components/manage/InviteCandidateDialog";
import { API_URL, getPositionLabel, getWorkingFormLabel } from "@/config/variable";
import type { CandidateProfileDto } from "@/types/api";

type Payload = {
  code?: string;
  message?: string;
  candidate?: CandidateProfileDto;
  pendingInvitation?: { id: string; jobId: string; status: string } | null;
};

export const CandidateDetailView = ({ id }: { id: string }) => {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [justInvited, setJustInvited] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`${API_URL}/company/candidates/${id}`, {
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
  }, [id]);

  if (loading) {
    return <div className="surface h-[360px] animate-pulse" />;
  }

  if (payload?.code !== "success" || !payload.candidate) {
    return (
      <EmptyState
        title="Không xem được hồ sơ"
        description={
          payload?.message ||
          "Hồ sơ có thể đã được ứng viên ẩn. Nhà tuyển dụng không thể xem hồ sơ đã tắt hiển thị."
        }
        action={
          <Link href="/company-manage/candidates" className="btn-outline">
            <FaArrowLeft aria-hidden="true" /> Về danh sách ứng viên
          </Link>
        }
      />
    );
  }

  const candidate = payload.candidate;
  const pendingInvitation = payload.pendingInvitation || null;

  return (
    <>
      <div className="surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <LogoBox src={candidate.avatar} name={candidate.displayName} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl font-bold text-ink-900 dark:text-white">
              {candidate.displayName || "Ứng viên"}
            </h1>
            <p className="mt-1 text-[14px] text-ink-600 dark:text-ink-300">
              {candidate.headline || "Chưa cập nhật chức danh"}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-ink-500 dark:text-ink-400">
              <span className="inline-flex items-center gap-1.5">
                <FaUserTie aria-hidden="true" />
                {getPositionLabel(candidate.position)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FaBriefcase aria-hidden="true" />
                {getWorkingFormLabel(candidate.workingForm)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FaLocationDot aria-hidden="true" />
                {candidate.cityName || "Toàn quốc"}
              </span>
              <span>{candidate.yearsExperience} năm kinh nghiệm</span>
            </div>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="btn-primary"
              disabled={Boolean(pendingInvitation) || justInvited}
            >
              {pendingInvitation || justInvited ? "Đã gửi lời mời" : "Mời ứng tuyển"}
            </button>
          </div>
        </div>

        {(pendingInvitation || justInvited) && (
          <p className="mt-5 rounded-lg bg-warning-50 px-3.5 py-2.5 text-[12.5px] font-medium text-warning-700 dark:bg-warning-500/10 dark:text-warning-300">
            Bạn đã có lời mời đang chờ ứng viên phản hồi. Theo dõi tại “Lời mời đã gửi”.
          </p>
        )}

        {candidate.summary && (
          <section className="mt-6 border-t border-ink-100 pt-5 dark:border-ink-800">
            <h2 className="font-display text-[14px] font-bold text-ink-900 dark:text-white">
              Giới thiệu
            </h2>
            <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-600 dark:text-ink-300">
              {candidate.summary}
            </p>
          </section>
        )}

        {candidate.technologies.length > 0 && (
          <section className="mt-5 border-t border-ink-100 pt-5 dark:border-ink-800">
            <h2 className="font-display text-[14px] font-bold text-ink-900 dark:text-white">
              Kỹ năng
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {candidate.technologies.map((skill) => (
                <span key={skill} className="chip">
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {(candidate.expectedSalaryMin > 0 || candidate.expectedSalaryMax > 0) && (
          <section className="mt-5 border-t border-ink-100 pt-5 dark:border-ink-800">
            <h2 className="font-display text-[14px] font-bold text-ink-900 dark:text-white">
              Mức lương mong muốn
            </h2>
            <p className="mt-1.5 text-[14px] font-semibold text-success-600 dark:text-success-500">
              <Salary
                min={candidate.expectedSalaryMin}
                max={candidate.expectedSalaryMax}
                currency={candidate.expectedSalaryCurrency}
              />
            </p>
            <p className="mt-1 text-[11.5px] text-ink-400">
              Số tiền gốc theo loại tiền ứng viên chọn, không bị quy đổi khi lưu.
            </p>
          </section>
        )}

        <div className="mt-6 border-t border-ink-100 pt-5 text-[11.5px] text-ink-400 dark:border-ink-800">
          Hồ sơ không bao gồm email, số điện thoại hay file CV. Khi ứng viên chấp nhận lời mời, họ
          vẫn cần tự ứng tuyển để gửi CV cho bạn.
        </div>
      </div>

      <div className="mt-4">
        <Link href="/company-manage/candidates" className="btn-outline btn-sm">
          <FaArrowLeft aria-hidden="true" /> Về danh sách ứng viên
        </Link>
      </div>

      <InviteCandidateDialog
        open={inviteOpen}
        candidateId={candidate.id}
        candidateName={candidate.displayName}
        onClose={() => setInviteOpen(false)}
        onSent={() => setJustInvited(true)}
      />
    </>
  );
};

