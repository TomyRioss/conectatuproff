import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/search",
        has: [{ type: "query", key: "q", value: "(?<q>.+)" }],
        destination: "/buscar?servicio=:q",
        permanent: false,
      },
      { source: "/search", destination: "/buscar", permanent: false },
    ];
  },
};

export default nextConfig;
