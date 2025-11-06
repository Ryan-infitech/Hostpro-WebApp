/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optimized for Vercel deployment
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    domains: ["localhost", "vercel.app"],
    formats: ["image/webp", "image/avif"],
  },
  // Enable compression
  compress: true,
  // Optimize for production
  swcMinify: true,
  // Experimental features for better performance
  experimental: {
    optimizePackageImports: ["lucide-react", "@radix-ui/react-icons"],
  },
  // Webpack config to ignore optional dependencies
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Ignore optional dependencies for socket.io-client in browser
      config.resolve.fallback = {
        ...config.resolve.fallback,
        bufferutil: false,
        "utf-8-validate": false,
      };
    }

    // Suppress all warnings for optional WebSocket dependencies
    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      // Ignore optional ws dependencies
      { module: /node_modules\/ws\/lib\/buffer-util\.js/ },
      { module: /node_modules\/ws\/lib\/validation\.js/ },
      // Ignore all "Can't resolve" warnings for these optional packages
      (warning) => {
        return (
          warning.message.includes("Can't resolve 'bufferutil'") ||
          warning.message.includes("Can't resolve 'utf-8-validate'")
        );
      },
    ];

    // Hide Module not found warnings in console
    const originalWarn = config.infrastructureLogging?.level;
    config.infrastructureLogging = {
      level: "error",
    };

    return config;
  },
  // Proxy API requests to backend
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:5000/api/:path*",
      },
    ];
  },
  // Custom headers for better SEO and security
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
