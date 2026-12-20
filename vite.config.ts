import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// The version and build moment shown in «برنامجي» (D-VER-1): day/month and hour:minute, Morocco time.
const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
const built = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Casablanca', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(new Date()).replace(',', '');

// D-TAJWID-3: onnxruntime-web's 28 MB WebGPU runtime file is not shipped: the recitation checker downloads its runtime
// files (with the model) once from tilawa.dev when the user asks for the check, so the app stays small.
const dropOrtWasm = {
  name: 'drop-ort-wasm',
  generateBundle(_: unknown, bundle: Record<string, unknown>) {
    for (const f of Object.keys(bundle)) if (/ort-wasm.*\.wasm$/.test(f)) delete bundle[f];
  },
};

// The new Manhaji app. reference/v23 is never served or bundled: it is a read-only model.
export default defineConfig({
  base: './',
  plugins: [react(), dropOrtWasm],
  define: { __APP_VERSION__: JSON.stringify(version), __APP_BUILT__: JSON.stringify(built) },
  build: { outDir: 'dist', target: 'es2022', assetsInlineLimit: 0 },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
