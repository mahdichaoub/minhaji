import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// S33 (D-TAJWID-2, MK10, D-S04-1): the course is one removable folder, src/tajwid/. Only App.tsx and Quran.tsx (D-TAJWID-MUSHAF-1; was Library.tsx)
// reach into it, and only through its index.ts. Nothing in it uses a raw colour or a timer, and its audio manifest
// matches the files on disk.

const ROOT = process.cwd();
const MOD = resolve(ROOT, 'src/tajwid');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const rel = (p: string) => relative(ROOT, p).split('\\').join('/');
const codeFiles = (dir: string) => walk(dir).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.d.ts'));

/** Every import / require / dynamic import in a file, as the text it names. */
function specifiers(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g)) out.push(m[1]!);
  return out;
}

describe('S33 tajwid module: one folder, one door', () => {
  it('only src/App.tsx and src/screens/quran/Quran.tsx (D-TAJWID-MUSHAF-1) import from src/tajwid, and only its index', () => {
    const importers: string[] = [];
    const bad: string[] = [];
    const files = walk(resolve(ROOT, 'src')).filter((f) => /\.(ts|tsx)$/.test(f) && !f.startsWith(MOD + '/'));
    for (const f of files) {
      for (const spec of specifiers(readFileSync(f, 'utf8'))) {
        if (!spec.startsWith('.')) continue;
        const target = resolve(dirname(f), spec);
        if (target !== MOD && !target.startsWith(MOD + '/')) continue;
        importers.push(rel(f));
        const ok = target === MOD || target === join(MOD, 'index') || /^index\.tsx?$/.test(relative(MOD, target));
        if (!ok) bad.push(`${rel(f)} imports ${spec}`);
      }
    }
    expect(bad).toEqual([]);
    expect(importers.sort()).toEqual(['src/App.tsx', 'src/screens/quran/Quran.tsx']);
  });

  it('nothing under src/tajwid imports a screen (src/screens/**) or the content index of another screen', () => {
    const bad: string[] = [];
    for (const f of codeFiles(MOD)) {
      for (const spec of specifiers(readFileSync(f, 'utf8'))) {
        if (!spec.startsWith('.')) continue;
        const target = resolve(dirname(f), spec);
        if (target.startsWith(resolve(ROOT, 'src/screens'))) bad.push(`${rel(f)} imports ${spec}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the S32 files are gone: src/content/tajwid.json, src/core/tajwid.ts and src/screens/tajwid/', () => {
    expect(existsSync(resolve(ROOT, 'src/content/tajwid.json'))).toBe(false);
    expect(existsSync(resolve(ROOT, 'src/core/tajwid.ts'))).toBe(false);
    expect(existsSync(resolve(ROOT, 'src/screens/tajwid'))).toBe(false);
  });

  it('src/content/index.ts no longer mentions the S32 tajwid content', () => {
    expect(readFileSync(resolve(ROOT, 'src/content/index.ts'), 'utf8')).not.toMatch(/tajwid/i);
  });

  it('the content:check script runs the course check (node tools/import-tajwid.mjs --check)', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
    expect(pkg.scripts['content:check']).toContain('node tools/import-tajwid.mjs --check');
  });

  it('src/tajwid/README.md says how to remove the module and how to swap the source', () => {
    const readme = readFileSync(join(MOD, 'README.md'), 'utf8');
    expect(readme).toContain('src/tajwid/');
    expect(readme).toContain('tools/import-tajwid.mjs');
    expect(readme).toMatch(/source/);
  });
});

describe('S33 tajwid module: styles and timers (MK10, R18)', () => {
  it('no hex colour, rgb(), rgba(), hsl() or hsla() in src/tajwid css or tsx: only Nour tokens (var(--…))', () => {
    const files = walk(MOD).filter((f) => /\.(css|tsx|ts)$/.test(f) && !f.endsWith('.d.ts'));
    const bad: string[] = [];
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      if (/#[0-9a-fA-F]{3,8}\b/.test(text)) bad.push(`${rel(f)} has a hex colour`);
      if (/\b(rgba?|hsla?)\(/i.test(text)) bad.push(`${rel(f)} has rgb/hsl`);
    }
    expect(bad).toEqual([]);
    expect(files.some((f) => f.endsWith('.css')), 'the module has a css file').toBe(true);
  });

  it('no setInterval in src/tajwid (the player reacts to the audio element\'s own events, R18)', () => {
    const bad = codeFiles(MOD).filter((f) => /setInterval\s*\(/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(bad).toEqual([]);
  });
});

describe('S33 tajwid module: the audio manifest matches the files', () => {
  interface Manifest {
    reciter: string;
    reciterLatin: string;
    riwaya: string;
    licence: string;
    from: string;
    clips: Record<string, { file: string; url: string; sha256: string; seconds: number }>;
  }

  it('the manifest has the reciter, the riwaya and the licence CC0 1.0', () => {
    const m = JSON.parse(readFileSync(join(MOD, 'audio/manifest.json'), 'utf8')) as Manifest;
    expect(m.reciter).toBe('عاقب عزيز');
    expect(m.reciterLatin).toBe('Aaqib Azeez');
    expect(m.riwaya).toBe('حفص');
    expect(m.licence).toBe('CC0 1.0');
    expect(typeof m.clips).toBe('object');
  });

  it('every clip in the manifest is a file in src/tajwid/audio with the same sha256 (zero clips passes)', () => {
    const m = JSON.parse(readFileSync(join(MOD, 'audio/manifest.json'), 'utf8')) as Manifest;
    const bad: string[] = [];
    for (const [ref, clip] of Object.entries(m.clips)) {
      const p = join(MOD, 'audio', clip.file);
      if (!existsSync(p)) {
        bad.push(`${ref}: missing ${clip.file}`);
        continue;
      }
      const sum = createHash('sha256').update(readFileSync(p)).digest('hex');
      if (sum !== clip.sha256) bad.push(`${ref}: sha256 differs`);
    }
    expect(bad).toEqual([]);
  });

  it('the clips in the folder total at most 10 MB, and each is at most 250 KB', () => {
    const files = walk(join(MOD, 'audio')).filter((f) => f.endsWith('.ogg'));
    const sizes = files.map((f) => statSync(f).size);
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(10 * 1024 * 1024);
    for (const s of sizes) expect(s).toBeLessThanOrEqual(250 * 1024);
  });

  it('the vendored lesson files have their sha256 in SOURCE.md', () => {
    const md = readFileSync(join(MOD, 'source/SOURCE.md'), 'utf8');
    const files = readdirSync(join(MOD, 'source/lessons')).filter((f) => f.endsWith('.md'));
    expect(files).toHaveLength(34);
    for (const f of files) {
      const sum = createHash('sha256').update(readFileSync(join(MOD, 'source/lessons', f))).digest('hex');
      expect(md, f).toContain(sum);
    }
  });
});
