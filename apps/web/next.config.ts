import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const workspaceRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: workspaceRoot,
  transpilePackages: ["@pulse/core", "@pulse/db", "@pulse/ui"],
  async redirects() {
    return [
      {
        source: "/app",
        destination: "/app/overview",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
