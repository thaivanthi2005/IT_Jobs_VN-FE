import { API_URL } from "@/config/variable";
import { apiFetch } from "@/lib/api-fetch";

type QueryValue = string | number | boolean | undefined | null;

export type AdminApiResponse<T> = T & { code?: string; message?: string };

type AdminRequestOptions = Omit<RequestInit, "body"> & {
  query?: Record<string, QueryValue>;
  body?: unknown;
};

/**
 * Gọi API quản trị.
 * - Tự gắn `credentials: "include"` và (với mutation) CSRF token qua `apiFetch`.
 * - 401 => chuyển về `/admin/login`.
 * - HTTP lỗi khác (403 thiếu quyền, 429 quá tần suất, ...) => ném lỗi có message.
 * - Controller trả HTTP 200 kèm `{ code: "error" }` thì trả nguyên payload để
 *   trang tự quyết định (ví dụ đối soát VNPay thất bại vẫn cần cập nhật đơn).
 */
export const adminRequest = async <T = Record<string, unknown>>(
  path: string,
  options: AdminRequestOptions = {}
): Promise<AdminApiResponse<T>> => {
  const { query, body, headers, ...init } = options;
  let url = `${API_URL}${path}`;
  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && `${value}` !== "") {
        params.set(key, `${value}`);
      }
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const finalHeaders = new Headers(headers);
  let payload: BodyInit | undefined;
  if (body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await apiFetch(url, {
      credentials: "include",
      ...init,
      headers: finalHeaders,
      body: payload,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new Error("Không kết nối được máy chủ!");
  }

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.location.assign("/admin/login");
    }
    throw new Error("Phiên đăng nhập quản trị đã hết hạn. Vui lòng đăng nhập lại!");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || "Bạn không có quyền thực hiện thao tác này!");
  }
  if (!data) {
    throw new Error("Máy chủ trả về dữ liệu không hợp lệ!");
  }
  return data as AdminApiResponse<T>;
};

export const adminGet = <T = Record<string, unknown>>(
  path: string,
  query?: Record<string, QueryValue>
) => adminRequest<T>(path, { query });

export const adminSend = <T = Record<string, unknown>>(
  path: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown
) => adminRequest<T>(path, { method, body });

/** `YYYY-MM-DD` (từ `<input type="date">`) → ISO đầu ngày theo giờ máy người dùng. */
export const startOfDayIso = (date: string) => {
  if (!date) return undefined;
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};

/** `YYYY-MM-DD` (từ `<input type="date">`) → ISO cuối ngày theo giờ máy người dùng. */
export const endOfDayIso = (date: string) => {
  if (!date) return undefined;
  const parsed = new Date(`${date}T23:59:59.999`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};
