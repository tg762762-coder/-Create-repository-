import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend dev server proxies API + uploaded proof images to the Express server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
