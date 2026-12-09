"use client";

import { useCallback, useEffect, useRef } from "react";
import { TURNSTILE_SITE_KEY } from "@/config/variable";

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: (code?: string) => void;
  resetSignal?: number;
  className?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: (code?: string) => void;
          "expired-callback"?: () => void;
          theme?: "auto" | "light" | "dark";
          size?: "normal" | "flexible" | "compact";
        }
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

/**
 * Bật log để biết CHÍNH XÁC cái gì làm widget xoay lại.
 * Mặc định TẮT: log mỗi lần mount/reset làm rối console production.
 * Cần debug thì đổi thành true (hoặc đọc từ biến môi trường).
 */
const DEBUG = process.env.NEXT_PUBLIC_TURNSTILE_DEBUG === "true";
const log = (...args: unknown[]) => {
  if (DEBUG) console.log("[Turnstile]", new Date().toISOString().slice(11, 23), ...args);
};

const SCRIPT_ID = "cf-turnstile-script";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Chờ window.turnstile xuất hiện (api.js init global không đồng bộ với sự kiện load). */
function waitForTurnstileGlobal(timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const tick = () => {
      if (window.turnstile) {
        resolve();
        return;
      }
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error("window.turnstile không khả dụng sau khi script load"));
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });
}

/**
 * Nạp Turnstile api.js đúng MỘT lần cho toàn app (module-level singleton).
 * - Bắt cả sự kiện "error" để không treo im lặng khi mạng/adblock chặn challenges.cloudflare.com.
 * - Khi fail thì gỡ <script> lỗi + reset promise để lần sau còn retry được.
 */
let turnstileLoader: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("loadTurnstileScript chỉ chạy ở client"));
  }
  if (window.turnstile) return Promise.resolve();
  if (turnstileLoader) return turnstileLoader;

  turnstileLoader = new Promise<void>((resolve, reject) => {
    const fail = (message: string) => {
      document.getElementById(SCRIPT_ID)?.remove();
      turnstileLoader = null; // cho phép retry ở lần mount sau
      reject(new Error(message));
    };

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    const isNewScript = !script;

    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
    }

    const onLoad = () => {
      script?.removeEventListener("load", onLoad);
      script?.removeEventListener("error", onError);
      waitForTurnstileGlobal(5000).then(resolve).catch((err) => fail(err.message));
    };

    const onError = () => {
      script?.removeEventListener("load", onLoad);
      script?.removeEventListener("error", onError);
      fail("Không tải được Turnstile (mạng/adblock/CSP chặn challenges.cloudflare.com)");
    };

    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);

    if (isNewScript) {
      document.head.appendChild(script);
      return;
    }

    // <script> đã có sẵn trong DOM: có thể đã load xong hoặc đang load dở.
    // Poll trước; nếu quá hạn thì báo lỗi thay vì treo promise vĩnh viễn.
    waitForTurnstileGlobal(5000)
      .then(resolve)
      .catch((err) => fail(err.message));
  });

  return turnstileLoader;
}

/**
 * Cloudflare Turnstile Captcha Widget
 * Hiển thị checkbox xác thực người dùng mượt mà, bảo vệ form đăng ký.
 */
export const TurnstileWidget = ({
  onVerify,
  onExpire,
  onError,
  resetSignal = 0,
  className = "",
}: TurnstileWidgetProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  // Luôn giữ callback mới nhất mà không làm widget mount lại
  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onVerifyRef.current = onVerify;
    onExpireRef.current = onExpire;
    onErrorRef.current = onError;
  });

  /**
   * Nạp script (nếu cần) rồi render widget ĐÚNG MỘT LẦN.
   * isCancelled: mỗi lần chạy effect có cờ riêng, nên React Strict Mode
   * (mount → unmount → mount) không còn render đôi như khi dùng chung một ref.
   */
  const renderWidget = useCallback((isCancelled: () => boolean = () => false) => {
    loadTurnstileScript()
      .then(() => {
        if (isCancelled() || !containerRef.current || !window.turnstile) return;
        if (widgetIdRef.current) return; // đã có widget, không render thêm

        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: TURNSTILE_SITE_KEY,
            callback: (token: string) => {
              log("verified");
              if (!isCancelled()) onVerifyRef.current(token);
            },
            "expired-callback": () => {
              log("expired");
              if (!isCancelled()) onExpireRef.current?.();
            },
            "error-callback": (code?: string) => {
              console.error("[Turnstile] error code:", code);
              if (!isCancelled()) onErrorRef.current?.(code);
            },
            theme: "auto",
          });
          log("rendered", widgetIdRef.current);
        } catch (err) {
          console.error("[Turnstile] Render error:", err);
          if (!isCancelled()) onErrorRef.current?.("render-exception");
        }
      })
      .catch((err: Error) => {
        console.error("[Turnstile] Script load error:", err.message);
        if (!isCancelled()) onErrorRef.current?.("script-load");
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    log("mount");
    renderWidget(() => cancelled);

    return () => {
      cancelled = true;
      log("unmount");
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
      }
      widgetIdRef.current = null;
    };
  }, [renderWidget]); // chỉ mount một lần

  // Tín hiệu reset (vd: đăng ký thất bại)
  useEffect(() => {
    if (resetSignal <= 0) return;
    log("reset signal", resetSignal);

    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        return;
      } catch {
        // reset hỏng: gỡ widget cũ rồi render lại bên dưới
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
      }
      widgetIdRef.current = null;
    }

    // Widget chưa từng render (script lỗi lần đầu) -> thử render lại
    renderWidget();
  }, [resetSignal, renderWidget]);

  return (
    <div className={`flex justify-center my-3 ${className}`}>
      <div ref={containerRef} className="min-h-[65px] flex items-center justify-center" />
    </div>
  );
};