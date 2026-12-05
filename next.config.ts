import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Prevent Next.js (Turbopack) from bundling these server-only libraries.
  // They use dynamic requires / worker files that break when bundled.
  // Loading them at runtime from node_modules preserves the dynamic worker
  // resolution that pdfjs-dist needs.
  serverExternalPackages: [
    "pdf-parse",
    "pdfjs-dist",
    "unpdf",
    "mammoth",
    "nodemailer",
  ],
};

export default nextConfig;
