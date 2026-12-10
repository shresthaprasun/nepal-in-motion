import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nepal-in-motion/shared", "@nepal-in-motion/auth"],
  images: {
    unoptimized: true
  }
};

export default nextConfig;
