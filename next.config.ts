import type { NextConfig } from "next";
const clerkHost = (() => {
  try {
    return Buffer.from(
      (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "").replace(
        /^pk_(test|live)_/,
        "",
      ),
      "base64",
    )
      .toString()
      .replace(/\$$/, "");
  } catch {
    return "";
  }
})();
const clerkSource = /^[a-z0-9.-]+$/i.test(clerkHost)
  ? `https://${clerkHost}`
  : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${process.env.NODE_ENV === "development" ? "'unsafe-eval'" : ""} https://*.clerk.accounts.dev https://*.clerk.com https://challenges.cloudflare.com ${clerkSource}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${process.env.NODE_ENV === "development" ? "ws:" : ""} https://*.clerk.accounts.dev https://*.clerk.com https://api.stripe.com ${clerkSource}`,
  `frame-src https://*.clerk.accounts.dev https://*.clerk.com https://challenges.cloudflare.com https://checkout.stripe.com ${clerkSource}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self' https://checkout.stripe.com",
].join("; ");
const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  env: {
    // Clerk reads this public flag on both the server and the client.
    NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED:
      process.env.NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED ?? "1",
  },
  images: {
    remotePatterns: [
      "images.pexels.com",
      "images.unsplash.com",
      "cdn.simpleicons.org",
      "res.cloudinary.com",
      "i.dummyjson.com",
    ].map((hostname) => ({ protocol: "https" as const, hostname })),
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
            : []),
        ],
      },
    ];
  },
};
export default nextConfig;
