// The few Node built-ins the S33 tajwid tests use, typed by hand: no @types/node is listed in tsconfig and no new
// dependency is added (rule 7). Same approach as ui-node.d.ts. A script file (no imports), so the declarations are global.
declare module 'node:fs' {
  export function cpSync(src: string, dest: string, opts?: { recursive?: boolean }): void;
  export function mkdtempSync(prefix: string): string;
  export function rmSync(path: string, opts?: { recursive?: boolean; force?: boolean }): void;
}
declare module 'node:path' {
  export function resolve(...parts: string[]): string;
  export function dirname(path: string): string;
  export function relative(from: string, to: string): string;
}
declare module 'node:crypto' {
  interface TajwidHash {
    update(data: string | Uint8Array): TajwidHash;
    digest(encoding: 'hex'): string;
  }
  export function createHash(algorithm: string): TajwidHash;
}
declare module 'node:child_process' {
  export function spawnSync(
    command: string,
    args: string[],
    options?: { cwd?: string; encoding?: 'utf8' },
  ): { status: number | null; stdout: string };
}
declare module 'node:os' {
  export function tmpdir(): string;
}
declare var process: { cwd(): string; execPath: string };
