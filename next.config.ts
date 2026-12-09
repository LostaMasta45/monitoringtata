import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output:"standalone",
  devIndicators:false,
  // Reuse recently opened & prefetched menus for instant 0ms tab switching;
  // mutations and revision events still invalidate the router cache immediately.
  experimental: { staleTimes: { dynamic: 180, static: 300 } },
  async redirects() {
    return [{
      source: "/",
      has: [{ type: "host", value: "app.tatabersama.web.id" }],
      destination: "/w/ajm/overview",
      permanent: false,
    }, ...["/login", "/cobalogin2", "/reset-password", "/auth/:path*", "/progress/:path*", "/cobaprogress2/:path*"].map(source => ({
      source,
      destination: `https://tatabersama.web.id${source}`,
      has: [{ type: "host" as const, value: "app.tatabersama.web.id" }],
      permanent: false,
    })), ...["tatabersama.web.id", "www.tatabersama.web.id"].flatMap(host => [
      { source: "/w/:path*", destination: "https://app.tatabersama.web.id/w/:path*" },
      { source: "/cobaadmin/:path*", destination: "https://app.tatabersama.web.id/cobaadmin/:path*" },
      { source: "/cobaadmin2/:path*", destination: "https://app.tatabersama.web.id/cobaadmin2/:path*" },
      { source: "/access-denied", destination: "https://app.tatabersama.web.id/access-denied" },
    ].map(route => ({
      ...route,
      has: [{ type: "host" as const, value: host }],
      permanent: false,
    })))];
  },
  async headers(){
    const common=[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"X-Frame-Options",value:"DENY"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    ];
    return [
      {source:"/:path*",headers:common},
      {source:"/w/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]},
      {source:"/cobaadmin2/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]},
      ...["/login", "/cobalogin2", "/reset-password", "/auth/:path*"].map(source => ({
        source,
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      })),
    ];
  },
};

export default nextConfig;
