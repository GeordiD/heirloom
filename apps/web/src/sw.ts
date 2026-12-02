/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import {
  CacheableResponsePlugin,
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  Serwist,
} from 'serwist';

declare global {
  interface ServiceWorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const apiReads = new Set([
  '/api/v1/recipes',
  '/api/v1/meal-plan',
  '/api/v1/shopping-list',
  '/api/v1/shopping-list/creation-data',
]);
const recipeDetailPath = /^\/api\/v1\/recipes\/\d+$/;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // SSR pages: always fetch fresh from server, fall back to cache when offline
    {
      matcher: ({ request, url }) =>
        request.mode === 'navigate' && !url.pathname.startsWith('/api/'),
      handler: new NetworkFirst({
        cacheName: 'pages',
      }),
    },
    // API reads: store successful responses for offline use.
    {
      matcher: ({ sameOrigin, url }) =>
        sameOrigin && (apiReads.has(url.pathname) || recipeDetailPath.test(url.pathname)),
      handler: new NetworkFirst({
        cacheName: 'api-v1-reads',
        plugins: [
          new CacheableResponsePlugin({ statuses: [200] }),
          new ExpirationPlugin({ maxEntries: 128, maxAgeSeconds: 7 * 24 * 60 * 60 }),
        ],
      }),
    },
    // Versioned build assets (hashed filenames) — safe to cache indefinitely
    {
      matcher: ({ url }) => url.pathname.startsWith('/_build/'),
      handler: new CacheFirst({
        cacheName: 'build-assets',
      }),
    },
    // Images and other static files
    {
      matcher: ({ request }) => request.destination === 'image',
      handler: new CacheFirst({
        cacheName: 'images',
      }),
    },
  ],
});

serwist.addEventListeners();
