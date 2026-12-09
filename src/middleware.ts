import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { contentSecurityPolicy } from "@/lib/content-security-policy";

/**
 * Route guard for the two management areas.
 *
 * The backend signs the JWT with a `role` claim (`user` or `company`) and stores
 * it in an httpOnly cookie named `token` for both account types. Checking only
 * that the cookie existed was not enough: a signed-in candidate could open
 * `/company-manage/*`, land in a page whose data fetch returns nothing, and sit
 * on a skeleton forever because the component renders a loading state when its
 * own entity is null.
 *
 * This verifies the signature and the role, so each area only loads for the
 * account type it belongs to. A failed verification is treated as "not signed
 * in", and the visitor is sent to the login page for the area they asked for.
 */

/** Where to send a visitor who is not signed in for this area. */
const LOGIN_FOR = {
  user: "/user/login",
  company: "/company/login",
} as const;

type Area = keyof typeof LOGIN_FOR;

const areaOf = (pathname: string): Area =>
  pathname.startsWith("/company-manage") ? "company" : "user";

const secret = () => {
  const value = process.env.JWT_SECRET;
  /* Without a secret no token can be trusted, so every guarded route redirects.
     Failing closed is the safe direction for an auth check. */
  return value ? new TextEncoder().encode(value) : null;
};

async function guardManagementArea(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const area = areaOf(pathname);
  const token = request.cookies.get("token")?.value;
  const key = secret();

  if (token && key) {
    try {
      const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });

      /* Token của luồng khác (chờ 2FA `2fa-pending`, đặt lại mật khẩu `reset`)
         KHÔNG phải phiên đăng nhập. Backend đã từ chối chúng ở mọi API bảo vệ;
         nếu middleware này chỉ kiểm `role` thì người dùng có cookie tạm vẫn vào
         được trang quản lý (nội dung rỗng vì API không trả dữ liệu). Coi như
         chưa đăng nhập và đưa về trang login. */
      if (payload.purpose) {
        return NextResponse.redirect(new URL(LOGIN_FOR[area], request.url));
      }

      if (payload.role === area) return null;
      /* Signed in, but as the other account type: send them to their own area
         instead of a login page they do not need. */
      const home =
        payload.role === "company" ? "/company-manage/profile" : "/user-manage/profile";
      return NextResponse.redirect(new URL(home, request.url));
    } catch {
      /* expired or tampered token — fall through to the login redirect */
    }
  }

  return NextResponse.redirect(new URL(LOGIN_FOR[area], request.url));
}

export async function middleware(request: NextRequest) {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const csp = contentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  // Overwrite incoming values: only this server can select the CSP nonce.
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const path = request.nextUrl.pathname;
  const guarded = /^\/(user|company)-manage(?:\/|$)/.test(path);
  const redirect = guarded ? await guardManagementArea(request) : null;
  const response = redirect || NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  // A nonce must never be shared by cached HTML responses.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|effects/|favicon.ico|icon.svg|apple-icon.svg|manifest.webmanifest).*)"],
};
