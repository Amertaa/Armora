import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

// Client-side routes (see src/routes.tsx). Static hosts have no SPA fallback,
// so each route gets its own folder with a copy of index.html, plus 404.html.
const SPA_ROUTES = ['shop', 'cart', 'login', 'register', 'account', 'admin'];

function spaRouteFolders(): Plugin {
  let outDir = 'dist';
  return {
    name: 'armora-spa-route-folders',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = resolve(outDir, 'index.html');
      for (const route of SPA_ROUTES) {
        mkdirSync(resolve(outDir, route), { recursive: true });
        copyFileSync(index, resolve(outDir, route, 'index.html'));
      }
      copyFileSync(index, resolve(outDir, '404.html'));
    },
  };
}

export default defineConfig({
  plugins: [react(), spaRouteFolders()],
  css: { postcss: { plugins: [tailwindcss()] } },
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
});
