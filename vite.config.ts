import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// The version and build moment shown in «برنامجي» (D-VER-1): day/month and hour:minute, Morocco time.
const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
const built = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Casablanca', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(new Date()).replace(',', '');

// The new Manhaji app. reference/v23 is never served or bundled: it is a read-only model.
export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version), __APP_BUILT__: JSON.stringify(built) },
  build: { outDir: 'dist', target: 'es2022', assetsInlineLimit: 0 },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
