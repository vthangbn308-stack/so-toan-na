import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const rawBase = (process.env.VITE_BASE_PATH || '/').trim();
const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export default defineConfig({
  base: basePath,
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'icons';
            return 'vendor';
          }
          if (id.includes('/src/data/') || id.includes('\\src\\data\\')) {
            return 'curriculum';
          }
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/icon.svg',
        'icons/icon-180.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
      ],
      manifest: {
        id: basePath,
        name: 'Sổ Toán của Na',
        short_name: 'Sổ Toán',
        description: 'Ứng dụng học Toán Lớp 2 tư duy & nâng cao (Kết nối tri thức) tối ưu cho iPad, chạy tốt cả khi offline.',
        lang: 'vi',
        start_url: basePath,
        scope: basePath,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#6B9A84',
        background_color: '#FAF8F4',
        icons: [
          {
            src: `${basePath}icons/icon-192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${basePath}icons/icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: `${basePath}icons/icon.svg`,
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
});
