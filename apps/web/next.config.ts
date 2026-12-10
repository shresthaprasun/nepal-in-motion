import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nepal-invites/shared", "@nepal-invites/auth"]
};

export default nextConfig;
