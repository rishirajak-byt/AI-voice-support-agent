import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/ws': { target: 'ws://localhost:4000', ws: true, changeOrigin: true },
    },
  },
  build: command === 'build'
    ? {
        rollupOptions: {
          input: {
            main: resolve(__dirname, 'index.html'),
            widget: resolve(__dirname, 'src/widget/main.tsx'),
          },
          output: {
            entryFileNames: (chunk) =>
              chunk.name === 'widget' ? 'widget.js' : 'assets/[name]-[hash].js',
          },
        },
      }
    : {},
}));
