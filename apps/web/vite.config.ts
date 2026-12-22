import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  // @i18n/jsx-runtime wraps React's runtime to show Gujarati UI text in English (src/i18n-jsx)
  plugins: [react({ jsxImportSource: '@i18n' })],
  resolve: { alias: { '@i18n': path.resolve(__dirname, 'src/i18n-jsx'), '@': path.resolve(__dirname, 'src') } },
  server: { port: 5173, proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
  build: { chunkSizeWarningLimit: 900 },
});
