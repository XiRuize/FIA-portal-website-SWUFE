import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

/**
 * 第二套前端（西财朱红改版）。
 *
 * 与原前端并存时的约定：
 * - `base: '/v2/'` —— 构建产物挂在站点子路径下，Nginx 用 `location /v2/` 指到 `dist-v2/`；
 *   路由本身是 hash 路由（`/#/`、`/v2/#/`），因此换 base 不影响页面跳转。
 * - `build.outDir: '../dist-v2'` —— 产物统一落在仓库根目录，和原前端的 `dist/` 并排；
 *   outDir 在 project root 之外，必须显式 `emptyOutDir`，否则 Vite 不会清理旧产物。
 * - dev / preview 端口与第一套错开（5174 / 4174），两套可以同时起。
 */
const proxy = {
  '/api': { target: process.env.VITE_API_TARGET ?? 'http://127.0.0.1:8787', changeOrigin: false },
};

export default defineConfig({
  base: '/v2/',
  plugins: [
    react(),
    {
      name: 'fontsource-woff2-only',
      enforce: 'pre',
      transform(code, id) {
        if (!id.includes('@fontsource') || !id.endsWith('.css')) return null;
        return code.replace(/,\s*url\([^)]*\.woff(?:\?[^)]*)?\)\s*format\(['"]woff['"]\)/g, '');
      },
    },
  ],
  build: {
    outDir: '../dist-v2',
    emptyOutDir: true,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined) } },
  },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { host: '127.0.0.1', port: 5174, proxy },
  preview: { host: '127.0.0.1', port: 4174, proxy },
});
