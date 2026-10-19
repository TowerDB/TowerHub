import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forwards API calls, and the sitemap the API builds, to the .NET server's "http" launch
    // profile.
    proxy: {
      '/api': 'http://localhost:5080',
      '/sitemap.xml': 'http://localhost:5080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './vitest.setup.js',
  },
});
