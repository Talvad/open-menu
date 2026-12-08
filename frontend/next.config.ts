import type { NextConfig } from 'next';

// The API returns absolute CloudFront URLs. Allow whichever media origin is
// configured for this deployment instead of hardcoding a distribution hostname.
// Deployments set MEDIA_URL; the wildcard is only a local-build fallback.
const mediaUrl = process.env.MEDIA_URL?.trim();
const mediaOrigin = mediaUrl ? new URL(mediaUrl) : null;

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  images: {
    remotePatterns: [
      mediaOrigin
        ? {
            protocol: mediaOrigin.protocol === 'http:' ? 'http' : 'https',
            hostname: mediaOrigin.hostname,
          }
        : {
            protocol: 'https',
            hostname: '**.cloudfront.net',
          },
    ],
  },
};

export default nextConfig;
