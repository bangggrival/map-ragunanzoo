import type { NextConfig } from 'next';
import withPWAInit from '@ducanh2912/next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: false,
  workboxOptions: {
    disableDevLogs: true,
    runtimeCaching: [
      // Internal Tiles — cache aggressively
      {
        urlPattern: /\/tiles\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'internal-tiles',
          expiration: { maxEntries: 1000, maxAgeSeconds: 365 * 24 * 60 * 60 },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // OpenStreetMap tiles — cache for 7 days
      {
        urlPattern: /^https:\/\/[abc]\.tile\.openstreetmap\.org\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'osm-tiles',
          expiration: { maxEntries: 1000, maxAgeSeconds: 7 * 24 * 60 * 60 },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // OSRM Routing API — cache 1 day, network-first
      {
        urlPattern: /^https:\/\/routing\.openstreetmap\.de\/.*/i,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'osrm-routing',
          expiration: { maxEntries: 50, maxAgeSeconds: 24 * 60 * 60 },
          networkTimeoutSeconds: 5,
        },
      },
      {
        urlPattern: /\/api\/locations.*/i,
        handler: 'NetworkFirst',
        method: 'GET',
        options: {
          cacheName: 'api-locations',
          expiration: { maxEntries: 10, maxAgeSeconds: 5 * 60 },
          networkTimeoutSeconds: 3,
        },
      },
      {
        urlPattern: /\/api\/paths.*/i,
        handler: 'NetworkFirst',
        method: 'GET',
        options: {
          cacheName: 'api-paths',
          expiration: { maxEntries: 10, maxAgeSeconds: 10 * 60 },
          networkTimeoutSeconds: 3,
        },
      },
      {
        urlPattern: /\/api\/settings.*/i,
        handler: 'NetworkFirst',
        method: 'GET',
        options: {
          cacheName: 'api-settings',
          expiration: { maxEntries: 10, maxAgeSeconds: 10 * 60 },
          networkTimeoutSeconds: 3,
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  turbopack: {},
};

export default withPWA(nextConfig);
