import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { getAiStatus, runAiRequest, type AiRequestPayload } from './server/aiHandler';

function localAiProxyPlugin(): Plugin {
  const attachMiddleware = (
    middlewares: {
      use: (
        path: string,
        handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void,
      ) => void;
    },
    mode: string,
  ) => {
    middlewares.use('/api/ai', (req, res) => {
      // Load ALL .env vars server-side ONLY (empty prefix — never leaked to browser bundle)
      const env = loadEnv(mode, process.cwd(), '');
      res.setHeader('Content-Type', 'application/json');

      if (req.method === 'GET') {
        res.statusCode = 200;
        res.end(JSON.stringify(getAiStatus(env)));
        return;
      }

      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.end(JSON.stringify({ status: 'error', error: 'Method not allowed' }));
        return;
      }

      let rawBody = '';
      req.on('data', (chunk: Buffer) => {
        rawBody += chunk.toString('utf8');
        if (rawBody.length > 32_000) req.destroy();
      });
      req.on('end', () => {
        void (async () => {
          try {
            const payload = JSON.parse(rawBody || '{}') as AiRequestPayload;
            const out = await runAiRequest(env, payload);
            res.statusCode = 200;
            res.end(JSON.stringify(out));
          } catch (err) {
            res.statusCode = 502;
            res.end(
              JSON.stringify({
                status: 'error',
                error: err instanceof Error ? err.message : 'AI request failed',
              }),
            );
          }
        })();
      });
    });
  };

  return {
    name: 'vocabmate-local-ai-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares, server.config.mode);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares, 'production');
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    localAiProxyPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'VocabMate — Learn English from Telugu & Hindi',
        short_name: 'VocabMate',
        description:
          'Offline-first multilingual English learning platform for Telugu and Hindi speakers.',
        theme_color: '#0284C7',
        background_color: '#F0F9FF',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.dictionaryapi\.dev\/api\/v2\/entries\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'vocabmate-dictionary-api',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'vocabmate-google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
