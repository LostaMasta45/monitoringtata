import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output:"standalone",
  devIndicators:false,
  // Reuse recently opened menus; mutations and revision events still invalidate
  // the router cache. Keep intent-prefetched data on the same short lifetime.
  experimental: { staleTimes: { dynamic: 30, static: 30 } },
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
    ];
  },
};

export default nextConfig;
