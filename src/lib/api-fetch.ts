import { API_URL } from "@/config/variable";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
let tokenRequest: Promise<string> | null = null;

/** Fetch a fresh token after auth-cookie changes; share simultaneous handshakes. */
const csrfToken = (): Promise<string> => {
  if (!tokenRequest) {
    tokenRequest = fetch(`${API_URL}/auth/csrf`, {
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok || typeof data.csrfToken !== "string" || !data.csrfToken) {
        throw new Error("Không thể xác thực yêu cầu. Vui lòng thử lại!");
      }
      return data.csrfToken as string;
    }).finally(() => { tokenRequest = null; });
  }
  return tokenRequest;
};

/** All browser API mutations, including multipart uploads, pass through here. */
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  options.signal?.throwIfAborted();
  const api = new URL(API_URL, window.location.origin);
  const target = new URL(url, window.location.origin);
  if (target.origin !== api.origin || !target.pathname.startsWith(`${api.pathname.replace(/\/$/, "")}/`)) {
    throw new Error("Địa chỉ API không được phép!");
  }

  const method = (options.method || "GET").toUpperCase();
  if (SAFE_METHODS.has(method)) {
    return fetch(url, { ...options, credentials: "include" });
  }

  const send = async () => {
    const headers = new Headers(options.headers);
    headers.set("X-CSRF-Token", await csrfToken());
    options.signal?.throwIfAborted();
    return fetch(url, {
      ...options, method, headers,
      credentials: "include", cache: "no-store", redirect: "error",
    });
  };
  const response = await send();
  if (response.status === 403) {
    const error = await response.clone().json().catch(() => null);
    // A tab may have changed the auth cookies between the handshake and submit.
    // CSRF_INVALID is returned before any side effect, so one retry is safe.
    if (error?.errorCode === "CSRF_INVALID") return send();
  }
  return response;
}
