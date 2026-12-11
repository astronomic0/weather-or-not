import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig(({ mode }) => {
  const desktop = mode === 'desktop';
  return {
    base: './',
    define: { __APP_VERSION__: JSON.stringify(version) },
    build: { outDir: desktop ? 'dist/desktop' : 'dist/web', emptyOutDir: true },
    plugins: [
      react(),
      VitePWA({
        disable: desktop,
        registerType: 'prompt',
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: 'Weather or Not',
          short_name: 'Weather',
          description: 'A minimal, tactile weather app.',
          display: 'standalone',
          background_color: '#0d0d0f',
          theme_color: '#0d0d0f',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        },
      }),
    ],
  };
});
