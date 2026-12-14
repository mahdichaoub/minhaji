import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The new Manhaji app. reference/v23 is never served or bundled: it is a read-only model.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', target: 'es2022', assetsInlineLimit: 0 },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
