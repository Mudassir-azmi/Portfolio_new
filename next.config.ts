import type { NextConfig } from "next";

// Allow image optimization only for files in our Neon Object Storage bucket.
function storagePattern() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const bucket = process.env.NEON_BUCKET;
  if (!endpoint || !bucket) return [];
  const { hostname } = new URL(endpoint);
  return [{ protocol: "https" as const, hostname, port: "", pathname: `/${bucket}/uploads/**`, search: "" }];
}

// Origin of the Neon Object Storage endpoint (images, PDFs, presigned uploads).
function storageOrigin(): string {
  try {
    return process.env.AWS_ENDPOINT_URL_S3 ? new URL(process.env.AWS_ENDPOINT_URL_S3).origin : "";
  } catch {
    return "";
  }
}

// Content Security Policy without nonces, so pages stay static/cached (Cache
// Components). Inline scripts are allowed (Next's bootstrap and the theme
// script in app/layout.tsx); everything else is limited to this site and the
// storage bucket. Dev also needs eval and the HMR websocket.
function contentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV !== "production";
  const storage = storageOrigin();
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${storage}`,
    "font-src 'self' data:",
    `connect-src 'self' ${storage}${isDev ? " ws: wss:" : ""}`,
    `media-src 'self' ${storage}`,
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ]
    .map((d) => d.replace(/\s+/g, " ").trim())
    .join("; ");
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: storagePattern(),
  },
  // Basic browser security headers for every page.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy() },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
