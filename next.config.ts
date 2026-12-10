import type { NextConfig } from "next";
import { adminPages } from "./lib/admin-paths";

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  // Reuse recently opened & prefetched menus for instant 0ms tab switching;
  // inline small CSS chunks to eliminate render-blocking CSS requests for Lighthouse 100.
  experimental: {
    staleTimes: { dynamic: 180, static: 300 },
    inlineCss: true,
    optimizePackageImports: ["lucide-react", "motion", "gsap"],
  },
  async redirects() {
    return [{
      source: "/",
      has: [{ type: "host", value: "app.tatabersama.web.id" }],
      destination: "/dashboard",
      permanent: false,
    }, ...["tatabersama.web.id", "www.tatabersama.web.id"].flatMap(host => adminPages.flatMap(page => [
      { source: page.path, destination: `https://app.tatabersama.web.id${page.path}` },
      ...(page.segment === "projects" ? [{ source: `${page.path}/:path+`, destination: `https://app.tatabersama.web.id${page.path}/:path*` }] : []),
    ].map(route => ({ ...route, has: [{ type: "host" as const, value: host }], permanent: false })))), {
      source: "/w/ajm",
      destination: "/dashboard",
      permanent: false,
    }, {
      source: "/ringkasan",
      destination: "/dashboard",
      permanent: false,
    }, ...adminPages.flatMap(page => [
      { source: `/w/ajm/${page.segment}`, destination: page.path, permanent: false },
      ...(page.segment === "projects" ? [{ source: `/w/ajm/${page.segment}/:path+`, destination: `${page.path}/:path*`, permanent: false }] : []),
    ]), ...["/login", "/cobalogin2", "/reset-password", "/auth/:path*", "/progress/:path*", "/cobaprogress2/:path*"].map(source => ({
      source,
      destination: `https://tatabersama.web.id${source}`,
      has: [{ type: "host" as const, value: "app.tatabersama.web.id" }],
      permanent: false,
    })), ...["tatabersama.web.id", "www.tatabersama.web.id"].flatMap(host => [
      { source: "/w/:path*", destination: "https://app.tatabersama.web.id/w/:path*" },
      { source: "/cobaadmin/:path*", destination: "https://app.tatabersama.web.id/cobaadmin/:path*" },
      { source: "/cobaadmin2/:path*", destination: "https://app.tatabersama.web.id/cobaadmin2/:path*" },
      { source: "/cobaadmin3/:path*", destination: "https://app.tatabersama.web.id/cobaadmin3/:path*" },
      { source: "/access-denied", destination: "https://app.tatabersama.web.id/access-denied" },
    ].map(route => ({
      ...route,
      has: [{ type: "host" as const, value: host }],
      permanent: false,
    })))];
  },
  async rewrites() {
    return adminPages.flatMap(page => [
      { source: page.path, destination: `/w/ajm/${page.segment}` },
      ...(page.segment === "projects" ? [{ source: `${page.path}/:path+`, destination: `/w/ajm/${page.segment}/:path*` }] : []),
    ]);
  },
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    return [
      { source: "/:path*", headers: common },
      { source: "/w/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      ...adminPages.flatMap(page => [page.path, ...(page.segment === "projects" ? [`${page.path}/:path*`] : [])].map(source => ({
        source, headers: [{ key: "Cache-Control", value: "private, no-store" }],
      }))),
      { source: "/cobaadmin2/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/cobaadmin3/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      ...["/login", "/cobalogin2", "/reset-password", "/auth/:path*"].map(source => ({
        source,
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      })),
    ];
  },
};

export default nextConfig;
