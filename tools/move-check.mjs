// B1 check: index.html + public/legacy/{app.js,early.css,late.css} hold exactly the v23 code,
// only moved. Run while no feature has moved yet (`node tools/move-check.mjs`). Drop it in B2.
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rx = /<style>([\s\S]*?)<\/style>/g;
const legacy = read('legacy/index.html');
const lines = legacy.split('\n');
const fail = (m) => { console.error(`move-check: ${m}`); process.exit(1); };
if (read('public/legacy/app.js') !== lines.slice(1195, 3165).join('\n') + '\n') fail('app.js differs from legacy lines 1196-3165');
const css = [...legacy.matchAll(rx)].map((m) => m[1]);
const pre = lines.slice(0, 1194).join('\n');
const nEarly = [...pre.matchAll(rx)].length;
if (read('public/legacy/early.css') !== css.slice(0, nEarly).join('\n') + '\n') fail('early.css differs');
if (read('public/legacy/late.css') !== css.slice(nEarly).join('\n') + '\n') fail('late.css differs');
const norm = (s) => s.split('\n').filter((l) => l.trim());
const oldM = norm([...lines.slice(0, 1194), '@@S@@', ...lines.slice(3166)].join('\n').replace(rx, ''));
const newM = norm(read('index.html')
  .replace('<link rel="stylesheet" href="./legacy/early.css">\n', '')
  .replace('<link rel="stylesheet" href="./legacy/late.css">\n', '')
  .replace('<script src="./legacy/app.js"></script>', '@@S@@'));
if (JSON.stringify(oldM) !== JSON.stringify(newM)) fail('index.html markup differs');
console.log(`move-check: ok (script ${lines.slice(1195, 3165).length} lines, ${css.length} style blocks, markup unchanged)`);
