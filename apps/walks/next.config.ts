import type { NextConfig } from "next";
import { loadRootEnv } from "../../scripts/load-root-env.mjs";

const nextConfig: NextConfig = {
  env: loadRootEnv(),
  transpilePackages: ["@nepal-in-motion/shared", "@nepal-in-motion/auth"],
  images: {
    unoptimized: true
  }
};

export default nextConfig;
