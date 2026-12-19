// S33 (D-TAJWID-2): builds the tajwid course from the vendored source, with no dependency.
//
//   node tools/import-tajwid.mjs           write src/tajwid/data/course.json and summary.json, print the report
//   node tools/import-tajwid.mjs --check   fail when a vendored file, course.json, summary.json or an audio clip
//                                          no longer matches (part of `npm run content:check`)
//   node tools/import-tajwid.mjs --refs    print the ayahs that need a recitation clip («surah:ayah» per line)
//
// Reads src/tajwid/source/ (lessons/*.md, units.ts.txt, rules.ts.txt, SOURCE.md) and src/content/quran.json.
// Nothing in the lesson text is changed, translated or fixed (rule 4); the Quran words shown on the paper are never
// taken from the lessons, only their word ranges in OUR mushaf text are worked out, by a letter skeleton
// (the idea follows the source's own scripts/build-quran.mjs, 0BSD). A phrase that is not found exactly once
// gets no range, so it shows no light, and it is named in the report.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// ───────────────────────────── the letter skeleton ─────────────────────────────

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0640\u06D6-\u06ED\u08D3-\u08FF]/g;

/** Skeletons of a word: every way its letters may be read in plain spelling (dagger alef, madda). */
function variants(word) {
  let t = word.normalize('NFC').replace(MARKS, '');
  t = t
    .replace(/[\u0671\u0623\u0625]/g, '\u0627') // ٱ أ إ → ا
    .replace(/\u0649/g, '\u064A') // ى → ي
    .replace(/\u0629/g, '\u0647') // ة → ه
    .replace(/\u0624/g, '\u0648') // ؤ → و
    .replace(/\u0626/g, '\u064A'); // ئ → ي
  let list = [t];
  if (t.includes('\u0622')) list = list.flatMap((x) => [x.replace(/\u0622/g, '\u0621\u0627'), x.replace(/\u0622/g, '\u0627')]);
  if (t.includes('\u0670')) {
    list = list.flatMap((x) => [
      x.replace(/\u0670/g, '\u0627'), // dagger alef as alef
      x.replace(/[\u0648\u064A]\u0670/g, '\u0627').replace(/\u0670/g, ''), // merged into a preceding و or ي
      x.replace(/\u0670/g, ''), // dropped
    ]);
  }
  return [...new Set(list)];
}

/** The main skeleton of a text, word by word, joined with one space (dagger alef as alef, madda as alef). */
export function skeleton(text) {
  return text
    .split(/\s+/)
    .map((w) => variants(w)[0] ?? '')
    .filter((w) => w !== '')
    .join(' ')
    .replace(/\u0622/g, '\u0627');
}

/** Every range [from, to] (inclusive, word numbers from 0) where the phrase's words are the ayah's words, whole words only. */
function findAll(words, phrase, lo = 0, hi = words.length - 1) {
  const need = phrase.split(/\s+/).map((w) => variants(w)).filter((v) => v[0] !== '');
  if (need.length === 0) return [];
  // stand-alone marks (empty skeleton) are skipped
  const at = [];
  for (let i = lo; i <= hi; i++) {
    const v = variants(words[i] ?? '');
    if (v[0] !== '') at.push({ i, v });
  }
  const out = [];
  for (let s = 0; s + need.length <= at.length; s++) {
    let ok = true;
    for (let k = 0; k < need.length && ok; k++) ok = at[s + k].v.some((x) => need[k].includes(x));
    if (ok) out.push([at[s].i, at[s + need.length - 1].i]);
  }
  return out;
}

/** The word range of a phrase inside an ayah text: exactly one match gives the range, none or many give null. */
export function matchPhrase(ayah, phrase) {
  const found = findAll(ayah.split(' '), phrase);
  return { range: found.length === 1 ? found[0] : null, count: found.length };
}

// ───────────────────────────── a small reader for the YAML the source uses ─────────────────────────────

/** keys, 'single quoted' strings, [a, b] lists, lists of maps, plain strings. Anything else is an error. */
function parseYaml(text, file, firstLine) {
  const lines = [];
  text.split('\n').forEach((raw, i) => {
    if (raw.trim() === '' || raw.trim().startsWith('#')) return;
    if (/\t/.test(raw.match(/^\s*/)[0])) throw new Error(`${file}:${firstLine + i}: a tab in the indent`);
    lines.push({ n: firstLine + i, indent: raw.match(/^ */)[0].length, s: raw.trim() });
  });
  let p = 0;
  const fail = (ln, msg) => {
    throw new Error(`${file}:${ln.n}: ${msg}`);
  };
  const scalar = (s, ln) => {
    if (s.startsWith("'")) {
      if (s.length < 2 || !s.endsWith("'") || /[^']'[^']/.test(s.slice(1, -1).replace(/''/g, ''))) fail(ln, `a quoted string that does not close: ${s.slice(0, 30)}`);
      return s.slice(1, -1).replace(/''/g, "'");
    }
    if (/^["|>&*!%@`{]/.test(s)) fail(ln, `a YAML form this reader does not take: ${s.slice(0, 30)}`);
    if (s.startsWith('[')) {
      if (!s.endsWith(']')) fail(ln, `a list that does not close: ${s.slice(0, 30)}`);
      const inner = s.slice(1, -1).trim();
      if (/['"[\]{}]/.test(inner)) fail(ln, `a list form this reader does not take: ${s.slice(0, 30)}`);
      return inner === '' ? [] : inner.split(',').map((x) => x.trim());
    }
    if (/: |\s#/.test(s)) fail(ln, `a plain value with ": " or " #" is not valid here: ${s.slice(0, 40)}`);
    return s;
  };
  const KEY = /^([A-Za-z_][\w-]*):(?: (.*))?$/;
  function parseMap(indent) {
    const o = {};
    while (p < lines.length && lines[p].indent === indent && !lines[p].s.startsWith('- ')) {
      const ln = lines[p];
      const m = KEY.exec(ln.s);
      if (!m) fail(ln, `expected "key: value", found: ${ln.s.slice(0, 40)}`);
      if (m[1] in o) fail(ln, `the key ${m[1]} twice`);
      p++;
      const rest = (m[2] ?? '').trim();
      if (rest !== '') o[m[1]] = scalar(rest, ln);
      else {
        const nx = lines[p];
        if (nx && (nx.indent > indent || (nx.indent === indent && nx.s.startsWith('- ')))) o[m[1]] = nx.s.startsWith('- ') ? parseSeq(nx.indent) : parseMap(nx.indent);
        else o[m[1]] = null;
      }
    }
    if (p < lines.length && lines[p].indent > indent) fail(lines[p], 'an indent that belongs to nothing');
    return o;
  }
  function parseSeq(indent) {
    const out = [];
    while (p < lines.length && lines[p].indent === indent && lines[p].s.startsWith('- ')) {
      const ln = lines[p];
      const rest = ln.s.slice(2).trim();
      if (KEY.test(rest)) {
        lines[p] = { n: ln.n, indent: indent + 2, s: rest };
        out.push(parseMap(indent + 2));
      } else {
        p++;
        out.push(scalar(rest, ln));
      }
    }
    return out;
  }
  if (lines.length === 0) return {};
  const v = parseMap(lines[0].indent);
  if (p < lines.length) fail(lines[p], 'text the reader could not place');
  return v;
}

// ───────────────────────────── the Markdown of a lesson ─────────────────────────────

/** **bold** and `code` into runs { t, b? }; code becomes plain text and is never merged with its neighbours. */
function inline(s, where) {
  const runs = [];
  let bold = false;
  let buf = '';
  const flush = () => {
    if (buf !== '') runs.push(bold ? { t: buf, b: true } : { t: buf });
    buf = '';
  };
  for (let i = 0; i < s.length; ) {
    if (s.startsWith('**', i)) {
      flush();
      bold = !bold;
      i += 2;
    } else if (s[i] === '`') {
      const j = s.indexOf('`', i + 1);
      if (j < 0) throw new Error(`${where}: a backtick that does not close`);
      flush();
      runs.push({ t: s.slice(i + 1, j) });
      i = j + 1;
    } else {
      buf += s[i];
      i++;
    }
  }
  if (bold) throw new Error(`${where}: ** that does not close: ${s.slice(0, 40)}`);
  flush();
  return runs;
}

const FENCE_TEXT = new Set(['rule', 'tip', 'note', 'warning']);
const FENCE_YAML = new Set(['examples', 'ayah', 'quiz', 'letters', 'mistake', 'compare']);

/** Markdown lines (no fences, no headings) into blocks: p, ul, ol, table, quote. */
function markdownBlocks(lines, file, firstLine) {
  const blocks = [];
  let i = 0;
  const at = () => `${file}:${firstLine + i}`;
  while (i < lines.length) {
    const l = lines[i];
    if (l.trim() === '') {
      i++;
      continue;
    }
    if (/^\s/.test(l)) throw new Error(`${at()}: an indented line this reader does not take: ${l.slice(0, 40)}`);
    if (l.startsWith('|')) {
      const rows = [];
      const start = i;
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
      if (rows.length < 3 || !/^[\s|:-]+$/.test(rows[1])) throw new Error(`${file}:${firstLine + start}: a table without a header and a separator row`);
      const w = cells(rows[0]).length;
      const body = rows.slice(2).map(cells);
      if (body.some((r) => r.length !== w)) throw new Error(`${file}:${firstLine + start}: a table row with another number of cells`);
      const run = (c) => inline(c, `${file}:${firstLine + start}`);
      blocks.push({ k: 'table', head: cells(rows[0]).map(run), rows: body.map((r) => r.map(run)) });
      continue;
    }
    const li = /^(?:([-*]) |(\d+)\. )(.*)$/.exec(l);
    if (li) {
      const ordered = li[2] !== undefined;
      const items = [];
      while (i < lines.length) {
        const m = /^(?:([-*]) |(\d+)\. )(.*)$/.exec(lines[i]);
        if (!m || (m[2] !== undefined) !== ordered) break;
        items.push(inline(m[3], `${file}:${firstLine + i}`));
        i++;
      }
      if (i < lines.length && lines[i].trim() !== '' && /^\s/.test(lines[i])) throw new Error(`${file}:${firstLine + i}: a list continuation line`);
      blocks.push({ k: ordered ? 'ol' : 'ul', items });
      continue;
    }
    if (l.startsWith('> ')) {
      blocks.push({ k: 'quote', t: inline(l.slice(2), at()) });
      i++;
      continue;
    }
    const start = i;
    const para = [];
    while (i < lines.length && lines[i].trim() !== '' && !lines[i].startsWith('|') && !/^(?:[-*] |\d+\. |> |#|```)/.test(lines[i])) para.push(lines[i++]);
    if (para.length === 0) throw new Error(`${file}:${firstLine + start}: a line this reader does not take: ${l.slice(0, 40)}`);
    blocks.push({ k: 'p', t: inline(para.join('\n'), `${file}:${firstLine + start}`) });
  }
  return blocks;
}

/** A refernce «2:27» into surah and ayah numbers, checked against the Quran. */
function parseRef(ref, quran, where) {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(String(ref ?? '').trim());
  if (!m) throw new Error(`${where}: a reference that is not surah:ayah: ${ref}`);
  const s = Number(m[1]);
  const a = Number(m[2]);
  const text = quran.s[s - 1]?.v[a - 1];
  if (text === undefined) throw new Error(`${where}: ${ref} is not in the Quran`);
  return { s, a, text, words: text.split(' ') };
}

const str = (v, where, key) => {
  if (typeof v !== 'string' || v === '') throw new Error(`${where}: ${key} is missing or not text`);
  return v;
};

function lessonFromFile(id, md, ctx) {
  const file = `lessons/${id}.md`;
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new Error(`${file}:1: no front matter`);
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error(`${file}: the front matter does not close`);
  const fm = parseYaml(lines.slice(1, end).join('\n'), file, 2);
  const lesson = {
    id,
    title: str(fm.title, file, 'title'),
    description: str(fm.description, file, 'description'),
    unit: str(fm.unit, file, 'unit'),
    order: Number(fm.order),
    minutes: Number(fm.minutes),
    source: `«تعلَّم التجويد» · dartajweed.com · 0BSD · commit ${ctx.commit.slice(0, 7)}`,
    needs_review: true,
    key: '',
    pages: [],
    listen: [],
    quiz: [],
    resources: [],
  };
  if (!Number.isInteger(lesson.order) || !Number.isInteger(lesson.minutes)) throw new Error(`${file}: order or minutes is not a number`);
  for (const r of fm.resources ?? []) lesson.resources.push({ title: str(r.title, file, 'resource title'), ...(r.note ? { note: r.note } : {}) });

  const report = ctx.report;
  /** a phrase of ours: counts matched and unmatched and says what was not found */
  const find = (kind, ref, words, phrase, lo, hi) => {
    const found = findAll(words, phrase, lo, hi);
    if (found.length === 1) {
      report.matched[kind] = (report.matched[kind] ?? 0) + 1;
      return found[0];
    }
    report.unmatched[kind] = (report.unmatched[kind] ?? 0) + 1;
    report.lines.push(`unmatched ${kind} · ${id} · ${ref} · «${phrase}» · ${found.length === 0 ? 'not found' : `found ${found.length} times`}`);
    return null;
  };

  let page = null;
  let group = null; // the ### heading directly above the listening blocks of this section
  let groupH = null; // that heading's block, removed from the page when the section holds only listening blocks
  let keyDone = false;
  const closeSection = () => {
    if (page && groupH && page.blocks[page.blocks.length - 1] === groupH) page.blocks.pop();
    group = null;
    groupH = null;
  };
  const closePage = () => {
    closeSection();
    if (page && page.blocks.length > 0) lesson.pages.push(page);
    page = null;
  };
  // text between the opening blockquote and the first ## heading opens the first page
  const pre = [];
  const push = (b) => {
    if (!page) pre.push(b);
    else page.blocks.push(b);
  };

  let i = end + 1;
  let plain = [];
  let plainStart = 0;
  const flushPlain = () => {
    if (plain.length === 0) return;
    const blocks = markdownBlocks(plain, file, plainStart + 1);
    for (const b of blocks) {
      if (!keyDone && b.k === 'quote' && !page) {
        keyDone = true;
        lesson.key = plain.find((x) => x.startsWith('> ')).slice(2);
        continue;
      }
      push(b);
    }
    plain = [];
  };
  while (i < lines.length) {
    const l = lines[i];
    const fence = /^```(\w*)\s*$/.exec(l);
    if (fence) {
      flushPlain();
      const kind = fence[1];
      const j = lines.findIndex((x, n) => n > i && /^```\s*$/.test(x));
      if (j < 0) throw new Error(`${file}:${i + 1}: a fence that does not close`);
      const inner = lines.slice(i + 1, j);
      const where = `${file}:${i + 1}`;
      if (FENCE_TEXT.has(kind)) {
        push({ k: kind, body: markdownBlocks(inner, file, i + 2) });
      } else if (FENCE_YAML.has(kind)) {
        const y = parseYaml(inner.join('\n'), file, i + 2);
        if (kind === 'letters') {
          push({
            k: 'letters',
            title: str(y.title, where, 'title'),
            items: y.items ?? [],
            ...(y.mnemonic ? { mnemonic: y.mnemonic } : {}),
            ...(y.note ? { note: y.note } : {}),
            ...(y.rule ? { rule: y.rule } : {}),
          });
        } else if (kind === 'mistake') {
          push({ k: 'mistake', wrong: inline(str(y.wrong, where, 'wrong'), where), right: inline(str(y.right, where, 'right'), where), why: inline(str(y.why, where, 'why'), where) });
        } else if (kind === 'compare') {
          push({
            k: 'compare',
            columns: (y.columns ?? []).map((c) => ({
              title: str(c.title, where, 'column title'),
              ...(c.rule ? { rule: c.rule } : {}),
              points: (c.points ?? []).map((x) => inline(x, where)),
            })),
          });
        } else if (kind === 'quiz') {
          for (const q of y.questions ?? []) {
            const item = {
              q: str(q.q, where, 'q'),
              options: q.options ?? [],
              answer: Number(q.answer),
              why: str(q.why, where, 'why'),
            };
            if (item.options.length !== 4 || !Number.isInteger(item.answer) || item.answer < 0 || item.answer > 3) throw new Error(`${where}: a question without 4 options or with an answer outside them: ${item.q}`);
            if (q.ref) {
              const r = parseRef(q.ref, ctx.quran, where);
              item.s = r.s;
              item.a = r.a;
              if (q.word) {
                const w = find('quiz word', q.ref, r.words, q.word);
                if (w) item.w = w;
              }
            }
            lesson.quiz.push(item);
          }
        } else {
          // examples and ayah: the listening items, in source order
          const heading = page && page.blocks[page.blocks.length - 1]?.k === 'h' && page.blocks[page.blocks.length - 1].level === 3 ? page.blocks[page.blocks.length - 1] : null;
          if (heading && !group) {
            group = heading.t.map((r) => r.t).join('');
            groupH = heading;
          }
          const blockRule = y.rule && y.rule !== 'none' ? y.rule : undefined;
          if (kind === 'examples') {
            for (const it of y.items ?? []) {
              const r = parseRef(it.ref, ctx.quran, where);
              const show = it.word ? find('word', it.ref, r.words, it.word) : null;
              let lit = [];
              if (it.highlight) {
                const h = show ? find('highlight', it.ref, r.words, it.highlight, show[0], show[1]) : find('highlight', it.ref, r.words, it.highlight);
                if (h) lit = [h];
              } else if (show) lit = [show]; // no highlight: the source lights the whole phrase
              const rule = it.rule ? (it.rule === 'none' ? undefined : it.rule) : blockRule;
              lesson.listen.push({ ...(group ? { group } : {}), kind: 'example', s: r.s, a: r.a, show, lit, ...(rule ? { rule } : {}), ...(it.note ? { note: it.note } : {}) });
            }
          } else {
            const r = parseRef(y.ref, ctx.quran, where);
            const show = y.show ? find('show', y.ref, r.words, y.show) : null;
            const marks = [...(y.highlight ? [{ text: y.highlight, rule: y.rule }] : []), ...(y.marks ?? [])];
            const lit = [];
            const ruleIds = [];
            for (const m of marks) {
              const h = show ? find('mark', y.ref, r.words, m.text, show[0], show[1]) : find('mark', y.ref, r.words, m.text);
              if (!h) continue;
              lit.push(h);
              if (m.rule && m.rule !== 'none' && !ruleIds.includes(m.rule)) ruleIds.push(m.rule);
            }
            const order = lit.map((x, n) => n).sort((a, b) => lit[a][0] - lit[b][0]);
            const sorted = order.map((n) => lit[n]);
            const rule = blockRule ?? (ruleIds.length === 1 ? ruleIds[0] : undefined);
            lesson.listen.push({
              ...(group ? { group } : {}),
              kind: 'ayah',
              s: r.s,
              a: r.a,
              show,
              lit: sorted,
              ...(rule ? { rule } : {}),
              ...(ruleIds.length > 1 ? { rules: ruleIds } : {}),
              ...(y.note ? { note: y.note } : {}),
            });
          }
        }
      } else {
        throw new Error(`${where}: a fence kind this reader does not take: «${kind}»`);
      }
      i = j + 1;
      continue;
    }
    const hm = /^(#{2,6}) (.*)$/.exec(l);
    if (hm) {
      flushPlain();
      if (hm[1] === '##') {
        closePage();
        page = { h: hm[2].trim(), blocks: pre.splice(0) };
      } else {
        closeSection();
        push({ k: 'h', level: hm[1].length, t: inline(hm[2].trim(), `${file}:${i + 1}`) });
      }
      i++;
      continue;
    }
    if (/^#/.test(l)) throw new Error(`${file}:${i + 1}: a heading this reader does not take: ${l.slice(0, 30)}`);
    if (plain.length === 0) plainStart = i;
    plain.push(l);
    i++;
  }
  flushPlain();
  closePage();
  // the h blocks keep their text as runs; the page chip and the listening group use the plain text
  if (lesson.key === '') throw new Error(`${file}: no opening blockquote`);
  if (lesson.pages.length === 0) throw new Error(`${file}: no rule page`);
  if (lesson.quiz.length === 0) throw new Error(`${file}: no quiz`);
  if (pre.length > 0) throw new Error(`${file}: text before the first ## heading and no ## heading`);
  // `level` is only needed while building
  for (const p of lesson.pages) for (const b of p.blocks) if (b.k === 'h') delete b.level;
  return lesson;
}

// ───────────────────────────── the course ─────────────────────────────

const read = (p) => readFileSync(p, 'utf8');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const unq = (s) => s.replace(/\\(.)/g, '$1');

/** The pinned commit, read from SOURCE.md. */
function commitOf(root) {
  const m = /Commit \| `([0-9a-f]{40})`/.exec(read(join(root, 'src/tajwid/source/SOURCE.md')));
  if (!m) throw new Error('SOURCE.md names no 40-character commit');
  return m[1];
}

export function buildCourse(root) {
  const src = join(root, 'src/tajwid/source');
  const quran = JSON.parse(read(join(root, 'src/content/quran.json')));
  const commit = commitOf(root);
  const report = { lines: [], matched: {}, unmatched: {} };

  const unitsText = read(join(src, 'units.ts.txt'));
  const units = [...unitsText.matchAll(/id:\s*'((?:[^'\\]|\\.)*)',\s*\n\s*title:\s*'((?:[^'\\]|\\.)*)',\s*\n\s*description:\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => ({ id: unq(m[1]), title: unq(m[2]), description: unq(m[3]) }));
  const rulesText = read(join(src, 'rules.ts.txt'));
  const rules = {};
  for (const m of rulesText.matchAll(/id:\s*'((?:[^'\\]|\\.)*)',\s*\n\s*name:\s*'((?:[^'\\]|\\.)*)'/g)) rules[unq(m[1])] = unq(m[2]);
  if (units.length === 0 || Object.keys(rules).length === 0) throw new Error('units.ts.txt or rules.ts.txt has no entries the reader knows');

  const ctx = { quran, commit, report };
  const files = readdirSync(join(src, 'lessons')).filter((f) => f.endsWith('.md')).sort();
  const lessons = files.map((f) => lessonFromFile(f.slice(0, -3), read(join(src, 'lessons', f)), ctx));
  lessons.sort((a, b) => a.order - b.order);
  const known = new Set(units.map((u) => u.id));
  for (const l of lessons) if (!known.has(l.unit)) throw new Error(`lessons/${l.id}.md: the unit «${l.unit}» is not in units.ts.txt`);
  const orders = new Set(lessons.map((l) => l.order));
  if (orders.size !== lessons.length) throw new Error('two lessons have the same order');
  const ruleIds = new Set();
  const noteRule = (id, where) => {
    if (id && id !== 'none' && !(id in rules)) report.lines.push(`unknown rule id «${id}» · ${where}`);
  };
  for (const l of lessons) {
    for (const it of l.listen) {
      noteRule(it.rule, l.id);
      for (const r of it.rules ?? []) noteRule(r, l.id);
    }
    for (const p of l.pages) for (const b of p.blocks) {
      if (b.k === 'letters') noteRule(b.rule, l.id);
      if (b.k === 'compare') for (const c of b.columns) noteRule(c.rule, l.id);
    }
  }
  void ruleIds;

  const course = {
    note: 'دروس التجويد منقولة كما هي من دورة «تعلَّم التجويد» المجّانية (dartajweed.com). قيد مراجعة معلّم تجويد مؤهَّل. لا يُغيَّر فيها حرف.',
    src: `«تعلَّم التجويد» (dartajweed.com) · 0BSD · commit ${commit.slice(0, 7)}`,
    riwaya: 'حفص',
    needs_review: true,
    units,
    rules,
    lessons,
  };
  const summary = { lessons: lessons.length, units: units.length, refs: refsOf(course).length, ids: lessons.map((l) => l.id) };

  // the report
  const m = Object.values(report.matched).reduce((a, b) => a + b, 0);
  const u = Object.values(report.unmatched).reduce((a, b) => a + b, 0);
  const head = [
    `tajwid import: ${lessons.length} lessons in ${units.length} units, ${lessons.reduce((n, l) => n + l.quiz.length, 0)} questions, ${refsOf(course).length} ayahs for clips`,
    `highlights and phrases mapped to our mushaf: ${m} matched, ${u} unmatched (${Object.entries(report.unmatched).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}); matched by kind: ${Object.entries(report.matched).map(([k, v]) => `${k} ${v}`).join(', ')}`,
    `lessons per unit: ${units.map((x) => `${x.id} ${lessons.filter((l) => l.unit === x.id).length}`).join(', ')}`,
  ];
  const quotes = [];
  const walk = (v, where) => {
    if (typeof v === 'string') {
      for (const q of v.matchAll(/«([^»]*)»/g)) if (/[\u0670\u0671\u06D6-\u06ED]/.test(q[1])) quotes.push(`${where}: «${q[1]}»`);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, where));
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => walk(x, where));
  };
  for (const l of lessons) walk([l.key, l.pages, l.listen, l.quiz], l.id);
  const lines = [...head, ...report.lines, `inline Uthmani quotes in the lesson text (${quotes.length}), for the content checker:`, ...quotes.map((q) => `  ${q}`)];
  return { course, summary, report: lines };
}

/** The ayahs that need a clip: every listening item and every ayah a quiz question quotes, once each, in Quran order. */
function refsOf(course) {
  const set = new Set();
  for (const l of course.lessons) {
    for (const it of l.listen) set.add(`${it.s}:${it.a}`);
    for (const q of l.quiz) if (q.s !== undefined) set.add(`${q.s}:${q.a}`);
  }
  return [...set].sort((x, y) => {
    const [a, b] = x.split(':').map(Number);
    const [c, d] = y.split(':').map(Number);
    return a - c || b - d;
  });
}

/** JSON with the first three levels spread over lines and everything deeper on one line (small diffs, small file). */
function pretty(v, depth = 0) {
  const pad = '  '.repeat(depth);
  if (v === null || typeof v !== 'object' || depth >= 3) return JSON.stringify(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return '[]';
    return `[\n${v.map((x) => `${pad}  ${pretty(x, depth + 1)}`).join(',\n')}\n${pad}]`;
  }
  const keys = Object.keys(v);
  if (keys.length === 0) return '{}';
  return `{\n${keys.map((k) => `${pad}  ${JSON.stringify(k)}: ${pretty(v[k], depth + 1)}`).join(',\n')}\n${pad}}`;
}

export const serialize = (v) => `${pretty(v)}\n`;

/** Checks the vendored files, the built JSON and the audio. Never writes. */
export function runCheck(root) {
  const problems = [];
  const src = join(root, 'src/tajwid/source');
  try {
    const md = read(join(src, 'SOURCE.md'));
    const listed = new Map();
    for (const m of md.matchAll(/^\|\s*`([^`]+)`\s*\|\s*([0-9a-f]{64})\s*\|/gm)) listed.set(m[1], m[2]);
    for (const [f, h] of listed) {
      const p = join(src, f);
      if (!existsSync(p)) problems.push(`SOURCE.md lists ${f} but the file is missing`);
      else if (sha(readFileSync(p)) !== h) problems.push(`${f} differs from its sha256 in SOURCE.md`);
    }
    for (const f of readdirSync(join(src, 'lessons')).filter((x) => x.endsWith('.md'))) {
      if (!listed.has(`lessons/${f}`)) problems.push(`lessons/${f} is not in SOURCE.md`);
    }
  } catch (e) {
    problems.push(`source: ${e.message}`);
  }
  let built = null;
  try {
    built = buildCourse(root);
  } catch (e) {
    problems.push(`build: ${e.message}`);
  }
  if (built) {
    const data = join(root, 'src/tajwid/data');
    for (const [name, value] of [['course.json', built.course], ['summary.json', built.summary]]) {
      const p = join(data, name);
      if (!existsSync(p)) problems.push(`${name} is missing (run node tools/import-tajwid.mjs)`);
      else if (read(p) !== serialize(value)) problems.push(`${name} is not what the tool builds from the source (run node tools/import-tajwid.mjs)`);
    }
    const quran = JSON.parse(read(join(root, 'src/content/quran.json')));
    for (const ref of refsOf(built.course)) {
      const [s, a] = ref.split(':').map(Number);
      if (quran.s[s - 1]?.v[a - 1] === undefined) problems.push(`the ref ${ref} is outside the Quran`);
    }
  }
  try {
    const mp = join(root, 'src/tajwid/audio/manifest.json');
    const manifest = JSON.parse(read(mp));
    let total = 0;
    for (const [ref, clip] of Object.entries(manifest.clips ?? {})) {
      const p = join(root, 'src/tajwid/audio', clip.file);
      if (!existsSync(p)) {
        problems.push(`audio: ${ref} lists ${clip.file} but the file is missing`);
        continue;
      }
      const buf = readFileSync(p);
      total += buf.length;
      if (sha(buf) !== clip.sha256) problems.push(`audio: ${clip.file} differs from its sha256 in the manifest`);
      if (buf.length > 250 * 1024) problems.push(`audio: ${clip.file} is over 250 KB`);
    }
    if (total > 10 * 1024 * 1024) problems.push('audio: the clips together are over 10 MB');
  } catch (e) {
    problems.push(`audio manifest: ${e.message}`);
  }
  return { ok: problems.length === 0, problems };
}

// ───────────────────────────── the command line ─────────────────────────────

function main(argv) {
  const root = process.cwd();
  if (argv.includes('--check')) {
    const r = runCheck(root);
    if (!r.ok) {
      console.error(`import-tajwid --check: ${r.problems.length} problem(s)\n` + r.problems.map((p) => `  - ${p}`).join('\n'));
      return 1;
    }
    console.log('import-tajwid --check: the vendored source, course.json, summary.json and the audio manifest all match');
    return 0;
  }
  const built = buildCourse(root);
  if (argv.includes('--refs')) {
    process.stdout.write(refsOf(built.course).join('\n') + '\n');
    return 0;
  }
  writeFileSync(join(root, 'src/tajwid/data/course.json'), serialize(built.course));
  writeFileSync(join(root, 'src/tajwid/data/summary.json'), serialize(built.summary));
  console.log(built.report.join('\n'));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    console.error(`import-tajwid: ${e.message}`);
    process.exitCode = 1;
  }
}
