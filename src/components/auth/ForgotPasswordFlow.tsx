"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FaArrowRight, FaCircleExclamation, FaCircleCheck } from "react-icons/fa6";
import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";
import { isStrongPassword, isValidEmail } from "@/lib/validation";
import { PasswordField } from "@/components/auth/PasswordField";
import { TurnstileWidget } from "@/components/auth/TurnstileWidget";

type Step = "email" | "otp" | "password" | "done";

const roleLabel = { user: "ứng viên", company: "nhà tuyển dụng" } as const;

/** Khung thông báo, dùng chung cho lỗi và thành công. */
const Notice = ({ tone, message }: { tone: "error" | "success"; message: string }) => {
  if (!message) return null;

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
      <span>{message}</span>
    </div>
  );
};

const OtpInput = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => (
  <div>
    <label htmlFor="otp" className="field-label">
      Mã xác thực <span className="text-danger-500">*</span>
    </label>
    <input
      id="otp"
      name="otp"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={8}
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 8))}
      placeholder="12345678"
      className="field h-11 text-center text-[18px] font-bold tracking-[6px]"
    />
    <p className="mt-1.5 text-[11.5px] text-ink-400">Mã gồm 8 chữ số, hiệu lực 5 phút.</p>
  </div>
);

export const ForgotPasswordFlow = ({ role = "user" }: { role?: "user" | "company" }) => {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [pending, setPending] = useState(false);
  /* Captcha cho bước 1 (gửi email). `resetCaptcha` để buộc widget xoay lại sau
     mỗi lần gửi thất bại — token Turnstile chỉ dùng được MỘT lần. */
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetCaptcha, setResetCaptcha] = useState(0);
  const [captchaError, setCaptchaError] = useState("");

  const loginHref = role === "company" ? "/company/login" : "/user/login";

  /** Gọi API và trả về data; tự gộp phần cấu hình fetch vào một chỗ. */
  const post = async (path: string, body: unknown) => {
    const res = await apiFetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    return (await res.json().catch(() => null)) as
      | { code?: string; message?: string; role?: string }
      | null;
  };

  // Bước 1 — gửi email lấy OTP (có xác minh Cloudflare Turnstile)
  const handleEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setError("");
    if (!email.trim()) return setError("Vui lòng nhập email của bạn!");
    if (!isValidEmail(email)) return setError("Email không đúng định dạng!");

    if (!turnstileToken) {
      setCaptchaError("Vui lòng hoàn thành xác minh Captcha bên dưới!");
      return;
    }
    setCaptchaError("");

    setPending(true);
    try {
      const data = await post("/auth/forgot-password", {
        email: email.trim(),
        role,
        turnstileToken,
      });

      if (!data || data.code === "error") {
        // Token đã bị server dùng/tiêu tốn => xoay lại widget cho lần sau
        setTurnstileToken("");
        setResetCaptcha((prev) => prev + 1);
        return setError(data?.message || "Không thể gửi mã xác thực!");
      }

      setInfo(data.message || "Mã xác thực đã được gửi tới email của bạn.");
      setTurnstileToken("");
      setStep("otp");
    } catch {
      setError("Không kết nối được máy chủ!");
      setTurnstileToken("");
      setResetCaptcha((prev) => prev + 1);
    } finally {
      setPending(false);
    }
  };

  // Bước 2 — xác thực OTP
  const handleOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setError("");
    if (otp.length !== 8) return setError("Mã xác thực phải gồm 8 chữ số!");

    setPending(true);
    try {
      const data = await post("/auth/verify-otp", { email: email.trim(), otp, role });

      if (!data) return setError("Không kết nối được máy chủ!");
      if (data.code === "error") return setError(data.message || "Mã xác thực không đúng!");

      setInfo("");
      setStep("password");
    } catch {
      setError("Không kết nối được máy chủ!");
    } finally {
      setPending(false);
    }
  };

  // Bước 3 — đặt mật khẩu mới
  const handlePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setError("");
    if (!isStrongPassword(password)) return setError("Mật khẩu chưa đáp ứng yêu cầu bảo mật!");
    if (password !== confirm) return setError("Mật khẩu nhập lại không khớp!");

    setPending(true);
    try {
      const data = await post("/auth/reset-password", { password });

      if (!data) return setError("Không kết nối được máy chủ!");
      if (data.code === "error") return setError(data.message || "Không thể đổi mật khẩu!");

      setStep("done");
    } catch {
      setError("Không kết nối được máy chủ!");
    } finally {
      setPending(false);
    }
  };


  // Bước 4 — xong
  if (step === "done") {
    return (
      <div className="space-y-4">
        <Notice tone="success" message="Đổi mật khẩu thành công! Vui lòng đăng nhập lại." />
        <Link href={loginHref} className="btn-primary h-11 w-full">
          Đăng nhập ngay
          <FaArrowRight className="text-[11px]" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Notice tone="error" message={error} />
      {step === "otp" && info && <Notice tone="success" message={info} />}

      {step === "email" && (
        <form onSubmit={handleEmail} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="field-label">
              Email tài khoản {roleLabel[role]} <span className="text-danger-500">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="ban@email.com"
              className="field h-11"
            />
            <p className="mt-1.5 text-[11.5px] text-ink-400">
              Nhập email bạn đã dùng để đăng ký. Chúng tôi sẽ gửi mã xác thực 8 chữ số.
            </p>
          </div>

          <TurnstileWidget
            onVerify={(token) => {
              setTurnstileToken(token);
              setCaptchaError("");
            }}
            onExpire={() => setTurnstileToken("")}
            onError={(code) => {
              setTurnstileToken("");
              setCaptchaError(
                code === "script-load"
                  ? "Không tải được Captcha (bị chặn mạng/adblock). Vui lòng tắt trình chặn và tải lại trang!"
                  : "Xác minh Captcha gặp lỗi, vui lòng thử lại!"
              );
            }}
            resetSignal={resetCaptcha}
          />

          {captchaError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-[12.5px] font-medium text-warning-700 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-300"
            >
              <FaCircleExclamation className="mt-0.5 shrink-0 text-[12px]" aria-hidden="true" />
              <span className="flex-1">{captchaError}</span>
              <button
                type="button"
                onClick={() => {
                  setCaptchaError("");
                  setResetCaptcha((prev) => prev + 1);
                }}
                className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline"
              >
                Thử lại
              </button>
            </div>
          )}

          <button type="submit" disabled={pending} className="btn-primary h-11 w-full">
            {pending ? "Đang gửi…" : "Gửi mã xác thực"}
            {!pending && <FaArrowRight className="text-[11px]" aria-hidden="true" />}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleOtp} noValidate className="space-y-4">
          <OtpInput value={otp} onChange={setOtp} />

          <button type="submit" disabled={pending} className="btn-primary h-11 w-full">
            {pending ? "Đang kiểm tra…" : "Xác thực mã"}
            {!pending && <FaArrowRight className="text-[11px]" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("email");
              setOtp("");
              setError("");
              setInfo("");
              /* Quay lại bước 1 => widget được mount lại (token cũ đã tiêu tốn) */
              setTurnstileToken("");
              setCaptchaError("");
            }}
            className="w-full text-center text-[12.5px] font-semibold text-ink-500 hover:text-brand-600 dark:text-ink-400"
          >
            Không nhận được mã? Gửi lại
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handlePassword} noValidate className="space-y-4">
          <PasswordField
            id="newPassword"
            label="Mật khẩu mới"
            value={password}
            onChange={setPassword}
            showRules
            autoComplete="new-password"
          />

          <div>
            <label htmlFor="confirmPassword" className="field-label">
              Nhập lại mật khẩu <span className="text-danger-500">*</span>
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              placeholder="••••••••"
              aria-invalid={Boolean(confirm) && confirm !== password}
              className={`field h-11 ${confirm && confirm !== password ? "border-danger-500" : ""}`}
            />
            {confirm && confirm !== password && (
              <p className="mt-1.5 text-[12px] font-medium text-danger-600">
                Mật khẩu nhập lại không khớp!
              </p>
            )}
          </div>

          <button type="submit" disabled={pending} className="btn-primary h-11 w-full">
            {pending ? "Đang cập nhật…" : "Đặt lại mật khẩu"}
            {!pending && <FaArrowRight className="text-[11px]" aria-hidden="true" />}
          </button>
        </form>
      )}
    </div>
  );
};

