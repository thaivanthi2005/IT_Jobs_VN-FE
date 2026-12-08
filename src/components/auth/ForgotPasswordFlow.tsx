"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FaArrowRight, FaCircleExclamation, FaCircleCheck } from "react-icons/fa6";
import { API_URL } from "@/config/variable";
import { isStrongPassword, isValidEmail } from "@/lib/validation";
import { PasswordField } from "@/components/auth/PasswordField";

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

  const loginHref = role === "company" ? "/company/login" : "/user/login";

  /** Gọi API và trả về data; tự gộp phần cấu hình fetch vào một chỗ. */
  const post = async (path: string, body: unknown) => {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    return (await res.json().catch(() => null)) as
      | { code?: string; message?: string; role?: string }
      | null;
  };

  // Bước 1 — gửi email lấy OTP
  const handleEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setError("");
    if (!email.trim()) return setError("Vui lòng nhập email của bạn!");
    if (!isValidEmail(email)) return setError("Email không đúng định dạng!");

    setPending(true);
    try {
      const data = await post("/auth/forgot-password", { email: email.trim(), role });

      if (!data) return setError("Không kết nối được máy chủ!");
      if (data.code === "error") return setError(data.message || "Không thể gửi mã xác thực!");

      setInfo(data.message || "Mã xác thực đã được gửi tới email của bạn.");
      setStep("otp");
    } catch {
      setError("Không kết nối được máy chủ!");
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

