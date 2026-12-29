import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(process.cwd()),
  outputFileTracingIncludes: { "/api/photo/*": ["./photos/**/*"] },
  turbopack: { root: path.resolve(process.cwd()) },
};

export default nextConfig;
