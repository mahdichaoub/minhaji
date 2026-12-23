// Windows and macOS ignore capitals in file names, and imports leave the extension out: two files such as
// `surah.ts` and `Surah.tsx` then clash and the app does not build there (it did on Linux only).
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('source file names', () => {
  it('never differ only by capitals in one folder', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const f of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
      if (!/\.(ts|tsx)$/.test(f)) continue;
      const key = join(f).replace(/\.tsx?$/, '').toLowerCase();
      const other = seen.get(key);
      if (other) clashes.push(`${other} <-> ${f}`);
      else seen.set(key, f);
    }
    expect(clashes).toEqual([]);
  });
});
