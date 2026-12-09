export function contentSecurityPolicy(nonce: string) {
  const development = process.env.NODE_ENV !== "production";
  const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL || "https://api.devjobs.click").origin;
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com https://cdn.tiny.cloud${development ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    // React/Three.js and TinyMCE use style attributes and generated stylesheets.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.tiny.cloud",
    "font-src 'self' data: https://fonts.gstatic.com https://cdn.tiny.cloud",
    "img-src 'self' data: blob: https://res.cloudinary.com https://*.supabase.co https://cdn.tiny.cloud https://sp.tinymce.com",
    `connect-src 'self' ${apiOrigin} https://challenges.cloudflare.com https://*.tiny.cloud https://sp.tinymce.com https://cloudflareinsights.com${development ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
    "frame-src 'self' blob: https://challenges.cloudflare.com https://res.cloudinary.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(development ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}
