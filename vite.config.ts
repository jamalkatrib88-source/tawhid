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
          if (id.includes('card-palettes-100') || id.includes('card-styles-100')) return 'design-catalogs';
          if (id.includes('/src/awards/')) return 'awards-studio';
          if (id.includes('/src/search/')) return 'hybrid-search';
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
