"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { FaArrowRight, FaCircleCheck, FaCircleExclamation, FaRotateRight } from "react-icons/fa6";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";

type Role = "user" | "company";

const MAX_CODE_LENGTH = 8;

/** Khung thông báo dùng chung cho lỗi và thành công. */
const Notice = ({ tone, children }: { tone: "error" | "success"; children: string }) => {
  if (!children) return null;

  const styles =
    tone === "error"
      ? "border-danger-200 bg-danger-50 text-danger-700 dark:border-danger-800 dark:bg-danger-950/40 dark:text-danger-400"
      : "border-success-200 bg-success-50 text-success-700 dark:border-success-800 dark:bg-success-900/20 dark:text-success-300";

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[12.5px] font-medium ${styles}`}
    >
      {tone === "error" ? (
        <FaCircleExclamation className="mt-0.5 shrink-0 text-[12px]" aria-hidden="true" />
      ) : (
        <FaCircleCheck className="mt-0.5 shrink-0 text-[12px]" aria-hidden="true" />
      )}
      <span className="flex-1">{children}</span>
    </div>
  );
};


/**
 * Bước 2/2 của đăng nhập: nhập mã OTP 8 số đã gửi qua email.
 *
 * Cookie tạm `pending2fa` (httpOnly, 10 phút) do API đặt ở bước 1 là thứ duy
 * nhất chứng minh người dùng đã đúng mật khẩu; ở đây chỉ cần gửi mã. Mã đúng
 * thì API phát cookie phiên `token` thật, và ta mới chuyển về khu quản lý.
 *
 * Không đọc được email từ cookie (httpOnly) nên địa chỉ email được truyền qua
 * query string để hiển thị cho người dùng biết kiểm tra hộp thư nào.
 */
export const FormVerifyTwoFactor = ({
  role = "user",
  emailHint = "",
}: {
  role?: Role;
  emailHint?: string;
}) => {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  /* Token chờ 2FA do bước 1 trả về, lưu trong sessionStorage. Cookie
     `pending2fa` không gửi được khi FE/API khác site (third-party cookie bị
     chặn), nên đây là nguồn chính; cookie chỉ là đường dự phòng. */
  const pendingToken = () => {
    try {
      return window.sessionStorage.getItem("pending2fa") || "";
    } catch {
      return "";
    }
  };

  const clearPendingToken = () => {
    try {
      window.sessionStorage.removeItem("pending2fa");
    } catch {
      /* sessionStorage bị chặn (chế độ riêng tư): không sao, cookie vẫn dự phòng */
    }
  };

  const isCompany = role === "company";
  const verifyEndpoint = `${API_URL}/${role}/verify-2fa`;
  const resendEndpoint = `${API_URL}/${role}/resend-2fa`;
  const successHref = isCompany ? "/company-manage/profile" : "/user-manage/profile";
  const loginHref = isCompany ? "/company/login" : "/user/login";
  const maskedEmail = emailHint ? ` ${emailHint}` : "";

  /* Đếm ngược cho nút "Gửi lại mã" để tránh người dùng bấm liên tục. */
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setInfo("");

    if (!/^\d{8}$/.test(otp)) {
      setError("Mã xác minh phải gồm đúng 8 chữ số!");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(verifyEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp, pendingToken: pendingToken() }),
        credentials: "include",
      });
      const data = await res.json().catch(() => null);

      if (!data || data.code === "error") {
        setError(data?.message || "Mã xác minh không đúng hoặc đã hết hạn!");
        setOtp("");
        inputRef.current?.focus();
        return;
      }

      clearPendingToken();

      /* Cookie phiên là httpOnly, đặt bởi API ở response vừa rồi. Tải lại toàn
         trang để middleware bảo vệ đọc được cookie trước khi vào khu quản lý. */
      window.location.assign(successHref);
    } catch {
      setError("Không kết nối được máy chủ!");
    } finally {
      setSubmitting(false);
    }
  };


  const handleResend = async () => {
    if (resending || cooldown > 0) return;

    setError("");
    setInfo("");
    setResending(true);
    try {
      const res = await apiFetch(resendEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pendingToken: pendingToken() }),
      });
      const data = await res.json().catch(() => null);

      if (!data || data.code === "error") {
        setError(data?.message || "Không gửi lại được mã. Vui lòng thử lại!");
        return;
      }

      if (data.pendingToken) {
        try {
          window.sessionStorage.setItem("pending2fa", data.pendingToken);
        } catch {
          /* không lưu được thì dựa vào cookie */
        }
      }

      setOtp("");
      setInfo(data.message || "Đã gửi lại mã xác minh. Vui lòng kiểm tra email!");
      setCooldown(30);
      inputRef.current?.focus();
    } catch {
      setError("Không kết nối được máy chủ!");
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Notice tone="error">{error}</Notice>
      <Notice tone="success">{info}</Notice>

      <div>
        <label htmlFor="otp" className="field-label">
          Mã xác minh <span className="text-danger-500">*</span>
        </label>
        <input
          ref={inputRef}
          id="otp"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={MAX_CODE_LENGTH}
          value={otp}
          onChange={(event) =>
            setOtp(event.target.value.replace(/\D/g, "").slice(0, MAX_CODE_LENGTH))
          }
          aria-invalid={Boolean(error)}
          aria-describedby="otp-help"
          placeholder="12345678"
          className={`field h-12 text-center text-[20px] font-bold tracking-[8px] ${
            error ? "border-danger-500" : ""
          }`}
        />
        <p id="otp-help" className="mt-1.5 text-[11.5px] text-ink-400">
          Nhập mã 8 chữ số đã gửi tới{maskedEmail || " email của bạn"}. Mã có hiệu lực 5 phút.
        </p>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary h-11 w-full">
        {submitting ? "Đang xác minh…" : "Xác minh & đăng nhập"}
        {!submitting && <FaArrowRight className="text-[11px]" aria-hidden="true" />}
      </button>

      <div className="flex flex-col items-center gap-2 text-[12.5px]">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="inline-flex items-center gap-1.5 font-semibold text-brand-600 transition-colors hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline dark:text-brand-400"
        >
          <FaRotateRight className="text-[10px]" aria-hidden="true" />
          {cooldown > 0
            ? `Gửi lại mã sau ${cooldown}s`
            : resending
              ? "Đang gửi lại…"
              : "Không nhận được mã? Gửi lại"}
        </button>

        <Link
          href={loginHref}
          className="text-ink-500 transition-colors hover:text-brand-600 dark:text-ink-400"
        >
          Quay lại đăng nhập
        </Link>
      </div>
    </form>
  );
};
