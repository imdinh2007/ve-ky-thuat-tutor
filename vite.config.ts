import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/opencode-go': {
        target: 'https://opencode.ai/inference/go',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/opencode-go/, ''),
        headers: {
          'User-Agent': 've-ky-thuat-tutor/1.0',
        },
      },
    },
  },
});
