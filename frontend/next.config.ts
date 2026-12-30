import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 纯静态导出：前端与后端解耦，镜像内用 Nginx 托管 out/
  output: "export",
  images: { unoptimized: true },
  trailingSlash: false,
};

export default nextConfig;
