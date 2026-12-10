import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nepal-invites/shared"],
  images: {
    unoptimized: true
  }
};

export default nextConfig;
