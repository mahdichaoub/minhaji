import { defineConfig } from 'vite';

// The app is served from index.html (a working copy of legacy/index.html that
// shrinks as features move into src/). quran.json and nawawi.json live in public/
// because the app fetches them by relative path.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2022', assetsInlineLimit: 0 },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
