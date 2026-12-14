
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          "https://billmint-backend-nxdb.onrender.com/api/:path*",
      },
    ];
  },
};

module.exports = nextConfig;
