/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // Required for Docker optimization
  reactStrictMode: true,
  // Ensure we bind to 0.0.0.0 in Docker
  experimental: {
    // any Next.js 16/React 19 experimental flags here
  },
};

export default nextConfig;
