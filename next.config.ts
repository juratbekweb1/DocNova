import withBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";

import { HIDDEN_TOOLS } from "./src/lib/hidden-tools";

const nextConfig: NextConfig = {
  reactCompiler: true,
  output: "standalone",
  poweredByHeader: false,

  serverExternalPackages: [
    "@prisma/client",
    "@prisma/engines",
    "@electric-sql/pglite",
    "pglite-prisma-adapter",
    "bcrypt",
    "bcryptjs",
  ],
  turbopack: {
    root: process.cwd(),
  },
  // `npm run dev` uses webpack. pptxgenjs (presentation export) references
  // `node:fs` / `node:https` for its Node build; in the browser bundle those
  // must resolve to empty modules, otherwise the presentation page fails to
  // compile and takes neighbouring routes down with it.
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource: { request: string }) => {
          resource.request = resource.request.replace(/^node:/, "");
        })
      );
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        https: false,
        http: false,
        path: false,
        os: false,
        stream: false,
        zlib: false,
      };
    }
    return config;
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion", "date-fns"],
    proxyClientMaxBodySize: "15mb",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  async redirects() {
    const moved = {
      ...HIDDEN_TOOLS,
      // Its switches saved nothing: the site sends no emails.
      "/dashboard/settings/notifications": "/dashboard/settings/profile",
    };
    return Object.entries(moved).map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
})(nextConfig);
