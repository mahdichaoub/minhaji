/**
 * Loads exact lines of the read-only v23 model so tests can check the new code gives the same results.
 * `tools/reference-check.mjs` guards the file, so line numbers never move.
 */
import v23Html from '../../reference/v23/index.html?raw';

const LINES = v23Html.split('\n');

/** Lines A..B (1-based, inclusive) of reference/v23/index.html. */
export const v23Lines = (a: number, b: number): string => LINES.slice(a - 1, b).join('\n');

/** Runs v23 code with the given globals and returns the named values it defines. */
export function v23Eval<T>(code: string, globals: Record<string, unknown>, names: string[]): T {
  const fn = new Function(...Object.keys(globals), `${code}\nreturn {${names.join(',')}};`);
  return fn(...Object.values(globals)) as T;
}
