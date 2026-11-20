import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolveDeployBasePath } from './src/game/systems/pwaManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Default relative base ('./') works reliably on both root-domain hosting (Netlify/Vercel)
// and subpath hosting (GitHub Pages). Override via VITE_BASE_PATH when needed.
const basePath = resolveDeployBasePath(process.env.VITE_BASE_PATH);

// https://vite.dev/config/
export default defineConfig({
  base: basePath,
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (!normalized.includes('/node_modules/')) {
            return undefined;
          }
          if (normalized.includes('/node_modules/phaser/')) {
            return 'vendor-phaser';
          }
          if (normalized.includes('/node_modules/react-dom/')) {
            return 'vendor-react-dom';
          }
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          return 'vendor';
        },
      },
    },
  },
});
