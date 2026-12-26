import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'www',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/awards/')) return 'awards-studio';
          if (id.includes('/src/cards/')) return 'cards-studio';
          if (id.includes('/src/analytics/')) return 'analytics-core';
          if (id.includes('/src/controllers/')) return 'app-controllers';
          return undefined;
        }
      }
    }
  },
  server: {
    port: 5173,
    host: true
  }
});
