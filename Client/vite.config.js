import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Vite compiles a module the first time it's requested, which held up the first visit to each
    // page. This compiles the pages and their imports when the server starts instead.
    warmup: {
      clientFiles: ['src/pages/**/*.jsx', '!src/pages/**/*.test.jsx'],
    },
    // Forwards API calls, and the sitemap the API builds, to the .NET server's "http" launch
    // profile. The string shorthand sets changeOrigin, which makes the API think it's on :5080
    // and send Discord sign-in back there. xfwd passes the original host along instead.
    proxy: {
      '/api': { target: 'http://localhost:5080', changeOrigin: false, xfwd: true },
      '/sitemap.xml': { target: 'http://localhost:5080', changeOrigin: false, xfwd: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './vitest.setup.js',
  },
});
