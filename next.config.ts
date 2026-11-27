import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    middlewareClientMaxBodySize: "250mb",
    serverActions: {
      bodySizeLimit: "250mb",
    },
  },
  // Decoupled from heavy backend-only packages - Next.js is pure frontend presentation layer
  serverExternalPackages: [],
  allowedDevOrigins: [
    "threefold-expand-unclasp.ngrok-free.dev",
    "*.ngrok-free.dev",
    "*.ngrok.io",
  ],
  async rewrites() {
    const backendUrl = process.env.BACKEND_API_URL || "http://localhost:8080";
    return {
      beforeFiles: [
        {
          source: "/api/:path*",
          destination: `${backendUrl}/api/:path*`,
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      {
        source: "/tools/pdf",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/convert-pdf",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/pdf-to-word",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/pdf-to-excel",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/pdf-to-powerpoint",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/word-to-pdf",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/excel-to-pdf",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/powerpoint-to-pdf",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/merge-pdf",
        destination: "/pdf/merge",
        permanent: true,
      },
      {
        source: "/tools/split-pdf",
        destination: "/pdf/split",
        permanent: true,
      },
      {
        source: "/tools/compress-pdf",
        destination: "/pdf/compress",
        permanent: true,
      },
      {
        source: "/tools/protect-pdf",
        destination: "/pdf/protect",
        permanent: true,
      },
      {
        source: "/tools/unlock-pdf",
        destination: "/pdf/unlock",
        permanent: true,
      },
      {
        source: "/tools/rotate-pdf",
        destination: "/pdf/rotate",
        permanent: true,
      },
      {
        source: "/tools/watermark-pdf",
        destination: "/pdf/watermark",
        permanent: true,
      },
      {
        source: "/tools/pdf-converter",
        destination: "/pdf",
        permanent: true,
      },
      {
        source: "/tools/image",
        destination: "/image",
        permanent: true,
      },
      {
        source: "/tools/convert-image",
        destination: "/image",
        permanent: true,
      },
      {
        source: "/tools/compress-image",
        destination: "/image/compress",
        permanent: true,
      },
      {
        source: "/tools/media",
        destination: "/media",
        permanent: true,
      },
      {
        source: "/tools/convert-media",
        destination: "/media",
        permanent: true,
      },
      {
        source: "/tools/compress-media",
        destination: "/media/compress",
        permanent: true,
      },
      {
        source: "/tools/convert-audio",
        destination: "/media",
        permanent: true,
      },
      {
        source: "/tools/convert-video",
        destination: "/media",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
