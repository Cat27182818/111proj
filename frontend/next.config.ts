import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 纯静态导出：构建产物 out/ 由服务器 Nginx 托管并反代 /api
  output: "export",
  images: { unoptimized: true },
  trailingSlash: false,
};

export default nextConfig;
