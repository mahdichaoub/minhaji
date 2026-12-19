// The recitation clips (S33): one short Ogg per ayah, found by Vite's glob in src/tajwid/audio and kept only when the
// manifest lists them. With no clip at all the course works and shows no player. The browser's own <audio> plays them.
import manifestJson from './audio/manifest.json';
import type { Manifest } from './types';

export const manifest = manifestJson as unknown as Manifest;

const files = import.meta.glob('./audio/*.ogg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The file's url by its name («002027.ogg»). */
const byName = new Map<string, string>(Object.entries(files).map(([p, url]) => [p.slice(p.lastIndexOf('/') + 1), url]));

/** The clip for «surah:ayah», or undefined when there is none. */
export function clipUrl(ref: string): string | undefined {
  const clip = manifest.clips[ref];
  return clip ? byName.get(clip.file) : undefined;
}

/** How many ayahs have a clip. */
export function clipCount(): number {
  return Object.keys(manifest.clips).filter((ref) => clipUrl(ref) !== undefined).length;
}
