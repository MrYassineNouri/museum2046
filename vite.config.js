import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The PWA service worker pre-caches the whole museum (code, fonts, icons) so it
// keeps working with no network — e.g. during the Channel Tunnel crossing.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['musee-mark.svg', 'fonts/*.woff'],
      manifest: {
        name: 'Musée 2046 — The Archive of Humanity',
        short_name: 'Musée 2046',
        description: 'An immersive, offline-ready museum of humanity’s achievements 2006–2046.',
        theme_color: '#0b1520',
        background_color: '#0b1520',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: '/musee-mark.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2,png,webmanifest}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
    }),
  ],
  server: { port: 5180 },
  preview: { port: 5181 },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: { manualChunks: { three: ['three'], r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'] } },
      onwarn(w, warn) { if (w.code === 'MODULE_LEVEL_DIRECTIVE') return; warn(w); },
    },
  },
});
