import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ...(process.env.NODE_ENV === "production" ? [{
          key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains",
        }] : []),
      ],
    }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    const editorKey = process.env.NEXT_PUBLIC_API_TINYMCE?.trim();
    if (!editorKey || /^(?:your_|no-api-key$)/i.test(editorKey)) {
      throw new Error(
        "Thiếu NEXT_PUBLIC_API_TINYMCE hợp lệ. Điền key trong .env rồi build lại FE; NEXT_PUBLIC_* được lấy lúc build."
      );
    }
  }
  return nextConfig;
}
