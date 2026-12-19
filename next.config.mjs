/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  output: "standalone",
  outputFileTracingExcludes: { "/*": ["./data/**/*"] },
  async rewrites() {
    return [
      {
        source: "/uploads/:file",
        destination: "/api/tool-logo/:file"
      }
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb"
    }
  }
};

export default nextConfig;
