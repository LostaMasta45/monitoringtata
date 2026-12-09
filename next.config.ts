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
      destination: "/cobaadmin2/ajm/overview",
      permanent: false,
    }, {
      source: "/w/:workspace/viewer",
      has: [{ type: "host", value: "app.tatabersama.web.id" }],
      destination: "/cobaadmin2/:workspace/portal",
      permanent: false,
    }, {
      source: "/w/:workspace/:path*",
      has: [{ type: "host", value: "app.tatabersama.web.id" }],
      destination: "/cobaadmin2/:workspace/:path*",
      permanent: false,
    }];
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
    ];
  },
};

export default nextConfig;
