import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/chicago-rss': {
        target: 'https://api.axios.com',
        changeOrigin: true,
        rewrite: () => '/feed/audience/chicago',
      },
    },
  },
});
