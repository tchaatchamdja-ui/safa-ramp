import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Injecte dans le service worker la liste des fichiers générés pour un fonctionnement hors-ligne
// dès la première visite (précache), avec un nom de cache propre à chaque build.
function precacheServiceWorker() {
  let assets = [];
  return {
    name: 'precache-sw',
    apply: 'build',
    generateBundle(_, bundle) { assets = Object.keys(bundle).filter((f) => f.startsWith('assets/')).map((f) => `./${f}`); },
    closeBundle() {
      const sw = path.resolve('dist/sw.js');
      const buildId = crypto.createHash('sha1').update(assets.join('|')).digest('hex').slice(0, 10);
      const src = fs.readFileSync(sw, 'utf8').replaceAll('__BUILD_ID__', buildId).replaceAll('__ASSETS__', JSON.stringify(assets));
      fs.writeFileSync(sw, src);
    }
  };
}

// L'application terrain est servie par Express sous /terrain en production
export default defineConfig({
  base: '/terrain/',
  plugins: [react(), precacheServiceWorker()],
  build: { outDir: 'dist', emptyOutDir: true },
  server: {
    port: 3001,
    proxy: { '/api': { target: 'http://localhost:5070', changeOrigin: true } }
  }
});
