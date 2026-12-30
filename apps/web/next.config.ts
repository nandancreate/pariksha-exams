import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@exams/db"],
};

export default nextConfig;
