"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FaArrowRight, FaCircleExclamation } from "react-icons/fa6";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import { isValidEmail } from "@/lib/validation";
import { PasswordField } from "@/components/auth/PasswordField";
import type { FieldErrors } from "@/types/forms";

export const FormLogin = ({ role = "user" }: { role?: "user" | "company" }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const endpoint = role === "company" ? `${API_URL}/company/login` : `${API_URL}/user/login`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: FieldErrors = {};
    if (!email.trim()) nextErrors.email = "Vui lòng nhập email của bạn!";
    else if (!isValidEmail(email)) nextErrors.email = "Email không đúng định dạng!";
    /* Chỉ kiểm tra "đã nhập mật khẩu". Không áp quy tắc độ dài/độ mạnh ở đây:
       những tài khoản tạo trước khi có quy tắc có thể dùng mật khẩu ngắn hơn,
       và chặn ở client khiến họ không thể đăng nhập dù mật khẩu đúng. Quy tắc
       độ mạnh thuộc về form đăng ký/đặt lại mật khẩu. */
    if (!password) nextErrors.password = "Vui lòng nhập mật khẩu!";

    setErrors(nextErrors);
    setServerError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const res = await apiFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
        credentials: "include",
      });
      const data = await res.json().catch(() => null);

      if (!data || data.code === "error") {
        setServerError(data?.message || "Đăng nhập thất bại!");
        return;
      }

      /* Đúng mật khẩu CHƯA phải là đăng nhập xong: API đặt cookie tạm
         `pending2fa` và chờ mã OTP gửi qua email. Chuyển sang bước 2 thay vì
         coi như thành công — trước đây nhảy thẳng về trang chủ nên người dùng
         luôn thấy mình "chưa đăng nhập".
 
         `pendingToken` được LƯU vào sessionStorage: khi FE và API khác site,
         trình duyệt không gửi lại cookie `pending2fa` (SameSite=Lax chặn
         third-party cookie), nên bước 2 phải gửi token này trong body. Không có
         nó, server luôn báo "Phiên xác minh đã hết hạn" dù mã OTP đúng. */
      if (data.requires2FA) {
        if (data.pendingToken) {
          window.sessionStorage.setItem("pending2fa", data.pendingToken);
        }
        const target = role === "company" ? "/company/verify-2fa" : "/user/verify-2fa";
        const hint = data.email ? `?email=${encodeURIComponent(data.email)}` : "";
        window.location.assign(`${target}${hint}`);
        return;
      }

      // Trường hợp 2FA bị tắt có chủ đích (MFA_REQUIRED=false): phiên đã được phát.
      window.location.assign(role === "company" ? "/company-manage/profile" : "/user-manage/profile");
    } catch {
      setServerError("Không kết nối được máy chủ!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-[12.5px] font-medium text-danger-700 dark:border-danger-800 dark:bg-danger-950/40 dark:text-danger-400"
        >
          <FaCircleExclamation className="mt-0.5 shrink-0 text-[12px]" aria-hidden="true" />
          {serverError}
        </div>
      )}

      <div>
        <label htmlFor="email" className="field-label">
          Email <span className="text-danger-500">*</span>
        </label>
        <input
          type="email"
          name="email"
          id="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          placeholder="ban@email.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={`field h-11 ${errors.email ? "border-danger-500" : ""}`}
        />
        {errors.email && (
          <p id="email-error" className="mt-1.5 text-[12px] font-medium text-danger-600">
            {errors.email}
          </p>
        )}
      </div>

      <PasswordField
        value={password}
        onChange={setPassword}
        error={errors.password}
        autoComplete="current-password"
      />

      <div className="-mt-1 text-right">
        <Link
          href={role === "company" ? "/company/forgot-password" : "/user/forgot-password"}
          className="text-[12px] font-semibold text-brand-600 hover:underline dark:text-brand-400"
        >
          Quên mật khẩu?
        </Link>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary h-11 w-full">
        {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
        {!submitting && <FaArrowRight className="text-[11px]" aria-hidden="true" />}
      </button>
    </form>
  );
};
