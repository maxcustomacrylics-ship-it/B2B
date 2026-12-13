import createNextIntlPlugin from "next-intl/plugin";
import { getLegacyRedirects } from "./src/lib/legacy-redirects.mjs";

const withNextIntl = createNextIntlPlugin();

const nextConfig = {
  // A running `next dev` writes to the same .next directory, and a
  // `next build` running alongside it corrupts the build output
  // ("Cannot find module './NNNN.js'"). Setting NEXT_DIST_DIR builds into a
  // scratch directory instead, so a production build can be verified without
  // disturbing a dev server that is still running. Unset (as on Vercel) this
  // is the default .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    formats: ["image/avif", "image/webp"],
    // Images uploaded from the admin area live in the public Supabase
    // Storage bucket `site-images`. Without this the optimizer refuses them
    // with "hostname not configured" and the page shows a broken image.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "xwchzipgujhughzngolj.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Specific legacy mappings first — Next.js applies the first matching
      // rule, so these must precede the catch-all /manufacturing/:path* rule.
      ...getLegacyRedirects(),
      { source: "/manufacturing", destination: "/services", statusCode: 301 },
      { source: "/manufacturing/:path*", destination: "/services/:path*", statusCode: 301 },
      // "/quote" used to be an alias of the contact form. "/en/quote" is now a
      // full quote-calculator page in its own right, so the bare path points
      // there directly instead of bouncing through /contact.
      { source: "/quote", destination: "/en/quote", statusCode: 301 },
      { source: "/products/precision-instruments", destination: "/products", statusCode: 301 },
      { source: "/en/products/precision-instruments", destination: "/en/products", statusCode: 301 },
      // Duplicate cake product removed: the newer slug (id 289, 2026-11-30)
      // is canonical; the older one is 301'd so any existing link keeps working.
      // Deploy this together with the DELETE in
      // SEO-Management/remove-duplicate-cake-product.sql.
      { source: "/products/acrylic-cake-display-stand", destination: "/products/cake-acrylic-display-stand", statusCode: 301 },
      { source: "/en/products/acrylic-cake-display-stand", destination: "/en/products/cake-acrylic-display-stand", statusCode: 301 },
    ];
  },
};

export default withNextIntl(nextConfig);
