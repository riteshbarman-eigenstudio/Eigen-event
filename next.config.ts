import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: __dirname },
  // Room for a 2 MB event image plus the form around it.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
