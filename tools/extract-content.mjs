// Copies the worship content of v23 into data files, exactly as written (step S02).
// It runs v23's own data lines (reference/v23/index.html 1197–1449) in a sandbox and writes
// src/content/schedule.json, library.json, adhkar.json (with the tasbih phrases, S06), quran-words.json (S07) and
// special-days.json (S09, the calendar's special-day lines) and programme.json (S10, the ready texts for your own
// dhikr and the «متى؟» words) and progress.json (S11, the score note and level words) and alerts.json (S12, the alerts and
// the messages at adhan, at your own dhikr and before a prayer's time ends). It never retypes or changes a text.
// Every entry with a virtue or source gets `source` (v23's src, or null) and `grade` (null:
// v23 had no grading; a person decides it later). Entries without both get `needs_review: true`.
// Usage: node tools/extract-content.mjs            (writes the files)
//        node tools/extract-content.mjs --check    (fails if the files differ from v23)
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const FIRST = 1197, LAST = 1449;
const lines = readFileSync('reference/v23/index.html', 'utf8').split('\n');
const code = lines.slice(FIRST - 1, LAST).join('\n');
const names = ['P', 'L', 'SABAH', 'MASA', 'NAWM', 'BAAD', 'HZ', 'SALAT', 'ADHAN', 'SAYYID'];
const ctx = vm.createContext({ S: { cfg: { hoff: 0 } }, D: new Date(2027, 0, 1), hj: () => null });
const out = vm.runInContext(`${code}\n;({${names.join(',')}})`, ctx);
// The tasbih phrases (S06) sit on one line further down: «const TSB=[...]».
const tsbAt = lines.findIndex((l) => l.startsWith('const TSB=['));
if (tsbAt < 0) throw new Error('TSB line not found in v23');
const TSB = vm.runInContext(`${lines[tsbAt]}\n;TSB`, vm.createContext({}));
// The forms of «الله» (and «الرحمن») the Quran page colours red (S07): «const JLW=new Set([...])».
const jlwAt = lines.findIndex((l) => l.startsWith('const JLW=new Set(['));
if (jlwAt < 0) throw new Error('JLW line not found in v23');
const JLW = vm.runInContext(`${lines[jlwAt]}\n;[...JLW]`, vm.createContext({}));

// The calendar's special days (S09): v23's own «function special(d)» is run on one sample day per rule,
// with a stand-in hijri date, and the line it adds is kept under the rule's name. Kinds are v23's
// (r Ramadan, e feast, g season, f fasting, w weekday).
const spAt = lines.findIndex((l) => l.startsWith('function special(d){'));
const spEnd = lines.findIndex((l, i) => i > spAt && l.startsWith('  return o}'));
if (spAt < 0 || spEnd < 0) throw new Error('special() not found in v23');
const special = vm.runInContext(`${lines.slice(spAt, spEnd + 1).join('\n')}\n;special`, vm.createContext({ hj: (d) => d.h }));
// rule name → [hijri month, hijri day, weekday 0 Sunday … 6 Saturday]; the rule's line is the last one added.
const SAMPLES = {
  ramadan: [9, 5, 2], eid_fitr: [10, 1, 2], dhul_hijja_ten: [12, 5, 2], arafah: [12, 9, 2], eid_adha: [12, 10, 2],
  tashreeq: [12, 11, 2], new_year: [1, 1, 2], tasua: [1, 9, 2], ashura: [1, 10, 2], white_days: [2, 13, 2],
  monday: [2, 5, 1], thursday: [2, 5, 4], friday: [2, 5, 5],
};
const specialDays = {};
for (const [rule, [m, d, w]] of Object.entries(SAMPLES)) {
  const o = special({ h: { m, d }, getDay: () => w });
  const last = o[o.length - 1];
  if (!last) throw new Error(`special(): no line for ${rule}`);
  specialDays[rule] = { t: last[0], kind: last[1] };
}

// «برنامجي» (S10): the ready texts offered for your own dhikr («const MYPRE=[...]») and the «متى؟» words («const WHEN={...}»).
const myAt = lines.findIndex((l) => l.startsWith('const MYPRE=['));
const whenAt = lines.findIndex((l) => l.startsWith('const WHEN={'));
if (myAt < 0 || whenAt < 0) throw new Error('MYPRE or WHEN line not found in v23');
const MYPRE = vm.runInContext(`${lines[myAt]}\n;MYPRE`, vm.createContext({}));
const MYWHEN = vm.runInContext(`${lines[whenAt]}\n;WHEN`, vm.createContext({}));

// «تقدّمي» (S11): the note under the score's parts («const IMNOTE='...'») and the level words («const ILV=...»).
const imAt = lines.findIndex((l) => l.startsWith("const IMNOTE='"));
const ilvAt = lines.findIndex((l) => l.startsWith('const ILV='));
if (imAt < 0 || ilvAt < 0) throw new Error('IMNOTE or ILV line not found in v23');
const IMNOTE = vm.runInContext(`${lines[imAt]}\n;IMNOTE`, vm.createContext({}));
const ILV = vm.runInContext(`${lines[ilvAt]}\n;ILV`, vm.createContext({}));
const levels = [80, 60, 40, 0].map((s) => ILV(s)[0]);

const WHEN = { isFri: 'friday', isThu: 'thursday', isFast: 'fasting_day' };
function clean(v) {
  if (typeof v === 'function') {
    if (!(v.name in WHEN)) throw new Error(`unknown day rule ${v.name}`);
    return WHEN[v.name];
  }
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      if (k === 'src') continue;
      o[k] = clean(x);
    }
    if ('f' in v || 'src' in v) {
      o.source = v.src ?? null;
      o.grade = null;
      o.needs_review = true;
    }
    return o;
  }
  return v;
}
const note = 'Copied by tools/extract-content.mjs from reference/v23/index.html lines 1197-1449. Do not edit the texts by hand.';
const tsbNote = `The tasbih phrases come from line ${tsbAt + 1} («const TSB»).`;

// Alerts (S12): the texts of v23's «function alerts()» (the list on Home and «تقدّمي»), «function evToday()» (the
// message at adhan, at your own dhikr's hour and half an hour before a prayer's time ends), the hour-dhikr message
// («function checkSlot») and the bell's empty line. Each text is read from v23's own string literals; a «${…}» in
// v23 becomes a named {placeholder}, and the code inside it is checked to be what this map expects.
function literals(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === "'" || c === '"') {
      let j = i + 1, t = '';
      while (src[j] !== c) { if (src[j] === '\\') { t += src[j + 1]; j += 2; } else t += src[j++]; }
      out.push({ t, exprs: [] }); i = j + 1;
    } else if (c === '`') {
      let j = i + 1, t = ''; const exprs = [];
      while (src[j] !== '`') {
        if (src[j] === '$' && src[j + 1] === '{') {
          let d = 1, k = j + 2, e = '';
          for (;;) {
            const ch = src[k];
            if (ch === '{') d++;
            else if (ch === '}') { d--; if (!d) break; }
            else if (ch === "'" || ch === '"' || ch === '`') { e += ch; k++; while (src[k] !== ch) e += src[k++]; }
            e += src[k++];
          }
          exprs.push(e); t += `\u0000${exprs.length - 1}\u0000`; j = k + 1;
        } else t += src[j++];
      }
      out.push({ t, exprs }); i = j + 1;
    } else i++;
  }
  return out;
}
const lineOf = (start) => { const at = lines.findIndex((l) => l.startsWith(start)); if (at < 0) throw new Error(`v23 line not found: ${start}`); return at; };
/** Literal n of a line; `names` gives the placeholder for each «${…}» and the code v23 has there. */
function text(at, n, names = []) {
  const l = literals(lines[at])[n];
  if (!l) throw new Error(`v23 line ${at + 1}: no literal ${n}`);
  if (l.exprs.length !== names.length) throw new Error(`v23 line ${at + 1} literal ${n}: ${l.exprs.length} parts, expected ${names.length}`);
  return l.t.replace(/\u0000(\d+)\u0000/g, (_, i) => {
    const [name, code] = names[Number(i)];
    if (l.exprs[Number(i)] !== code) throw new Error(`v23 line ${at + 1}: «${l.exprs[Number(i)]}» is not «${code}»`);
    return `{${name}}`;
  });
}
const inner = (code) => literals(code).map((l) => l.t);
const between = (html, re) => { const m = html.match(re); if (!m) throw new Error(`v23: ${re} not found`); return m[1]; };
const alAt = lineOf('function alerts(){');
const missedCode = "st.missed.map(f=>'صلاة '+FNAME[f]).join('، ')";
const fastCode = "w2===1?'الإثنين':w2===4?'الخميس':'من الأيام البيض'+(h2?' ('+h2.d+' من الشهر)':'')";
const [missedPrefix, missedJoin] = inner(missedCode);
const [monday, thursday, white, wOpen, wClose] = inner(fastCode);
const alHtmlAt = lineOf('const alHTML=');
const alHtml = literals(lines[alHtmlAt])[0];
const evAt = lineOf('function evToday(){');
const bellAt = lines.findIndex((l) => l.includes("else if(a==='bell'){"));
if (bellAt < 0) throw new Error('bell line not found in v23');
const toastAt = lineOf('function alertNow(');
const slotAt = lineOf('function checkSlot(){');
const evLits = inner(lines[evAt + 1]);
const ownLits = inner(lines[evAt + 2]);
const endAt = evAt + 3;
const alertWords = {
  missed_yesterday: text(alAt + 2, 1, [['prayers', missedCode]]),
  missed_item: `${missedPrefix}{name}`,
  list_join: missedJoin,
  score_danger: text(alAt + 3, 1, [['score', 'im.score']]),
  score_low: text(alAt + 3, 3, [['score', 'im.score']]),
  trend_down: text(alAt + 4, 1, [['points', '-st.trend']]),
  not_logged: text(alAt + 5, 11, [['name', 'FNAME[f]'], ['time', 'fmtT(T[k])']]),
  friday_eve: text(alAt + 6, 1),
  fasting_eve: text(alAt + 6, 3, [['day', fastCode]]),
  fasting_monday: monday,
  fasting_thursday: thursday,
  fasting_white: white,
  fasting_white_day: `${wOpen}{d}${wClose}`,
  good: text(alAt + 7, 1, [['score', 'im.score']]),
  log_now: between(alHtml.exprs[3], />([^<]+)<\/button>/),
  title: inner(lines[bellAt])[1],
  none: between(inner(lines[bellAt])[3], />([^<]+)<\/p>/),
  adhan_title: `${evLits[2]}{name}`,
  adhan_after: `${evLits[3]}{list}`,
  count_mark: `${evLits[0]}{n}`,
  adhan_default: evLits[5],
  own_title: ownLits[2],
  ends_title: text(endAt, 12, [['name', 'NAMES[k]']]),
  ends_body: inner(lines[endAt])[13],
  ok_button: between(literals(lines[toastAt])[1].t, />([^<]+)<\/button>/),
  hour_title: between(literals(lines[slotAt])[2].t, /<small>([^<]+)<\/small>/),
  hour_button: between(literals(lines[slotAt])[2].t, />([^<]+)<\/button>/),
};
if (evLits[4] !== missedJoin) throw new Error('v23: the adhan list join differs from the alerts join');

// «وقتي» (S30): the day plan's parts («const CATS=[...]», without their colours, which live in the ui tokens),
// the prayer blocks' minutes («const PDUR»), the time zones («const ZN», «const ZNM») and the two virtues the plan
// shows on its rows (inside «function placePieces», v23's final plan).
const catsAt = lineOf('const CATS=[');
const catsEnd = lines.findIndex((l, i) => i > catsAt && l.trimEnd().endsWith('];'));
const CATS = vm.runInContext(`${lines.slice(catsAt, catsEnd + 1).join('\n')}\n;CATS`, vm.createContext({}));
const pdurAt = lineOf('const PDUR=');
const PDUR = vm.runInContext(`${lines[pdurAt]}\n;PDUR`, vm.createContext({}));
const znAt = lineOf("const ZN=[");
const znmAt = lineOf('const ZNM=');
const ZN = vm.runInContext(`${lines[znAt]}\n;ZN`, vm.createContext({}));
const ZNM = vm.runInContext(`${lines[znmAt]}\n;ZNM`, vm.createContext({}));
const ppAt = lineOf('function placePieces(');
const virtueOf = (start) => {
  const at = lines.findIndex((l, i) => i > ppAt && l.trimStart().startsWith(start));
  if (at < 0) throw new Error(`v23: «${start}» not found in placePieces`);
  const m = lines[at].match(/Object\.assign\(b,(\{.*\})\);?\s*\}?\s*$/);
  if (!m) throw new Error(`v23 line ${at + 1}: virtue not found`);
  const o = vm.runInContext(`(${m[1]})`, vm.createContext({}));
  return { f: o.f, source: o.src ?? null, grade: null };
};
const planData = {
  cats: CATS.map((c) => ({ id: c.id, nm: c.nm, pref: [...c.pref] })),
  pdur: { ...PDUR },
  zones: [...ZN],
  zone_names: { ...ZNM },
  virtues: {
    din_fajr: virtueOf("if(b.cat==='din'&&b.z==='fajr')"),
    ahl: virtueOf("if(b.cat==='ahl')"),
  },
};

const files = {
  'src/content/schedule.json': { note, periods: clean(out.P) },
  'src/content/library.json': { note, categories: clean(out.L) },
  'src/content/adhkar.json': {
    note,
    morning: clean(out.SABAH), evening: clean(out.MASA), sleep: clean(out.NAWM),
    after_prayer: clean(out.BAAD), hour_dhikr: clean(out.HZ), hour_dhikr_target: 100,
    tasbih_note: tsbNote, tasbih: [...TSB],
  },
  'src/content/quran-words.json': {
    note: `Copied by tools/extract-content.mjs from reference/v23/index.html line ${jlwAt + 1} («const JLW»). Do not edit by hand.`,
    allah_words: [...JLW],
  },
  'src/content/special-days.json': {
    note: `Copied by tools/extract-content.mjs from reference/v23/index.html lines ${spAt + 1}-${spEnd + 1} («function special»). Do not edit by hand.`,
    days: specialDays,
  },
  'src/content/programme.json': {
    note: `Copied by tools/extract-content.mjs from reference/v23/index.html lines ${myAt + 1} («const MYPRE») and ${whenAt + 1} («const WHEN»). Do not edit by hand.`,
    presets: [...MYPRE],
    when: { ...MYWHEN },
  },
  'src/content/progress.json': {
    note: `Copied by tools/extract-content.mjs from reference/v23/index.html lines ${imAt + 1} («const IMNOTE») and ${ilvAt + 1} («const ILV»). Do not edit by hand.`,
    score_note: IMNOTE,
    levels: { from80: levels[0], from60: levels[1], from40: levels[2], below40: levels[3] },
  },
  'src/content/plan.json': {
    note: `Copied by tools/extract-content.mjs from reference/v23/index.html lines ${catsAt + 1}-${catsEnd + 1} («const CATS», colours left out), ${pdurAt + 1} («const PDUR»), ${znAt + 1}-${znmAt + 1} («const ZN», «const ZNM») and the two virtues in «function placePieces» (line ${ppAt + 1}). Do not edit by hand.`,
    ...planData,
  },
  'src/content/alerts.json': {
    note: `Copied by tools/extract-content.mjs from reference/v23/index.html lines ${alAt + 1}-${alAt + 8} («function alerts»), ${alHtmlAt + 1}, ${bellAt + 1}, ${evAt + 1}-${endAt + 1} («function evToday»), ${toastAt + 1} and ${slotAt + 1}. Do not edit by hand.`,
    words: alertWords,
  },
};
const check = process.argv.includes('--check');
let bad = 0;
for (const [path, data] of Object.entries(files)) {
  const text = JSON.stringify(data, null, 1) + '\n';
  if (check) {
    let cur = '';
    try { cur = readFileSync(path, 'utf8'); } catch {}
    if (cur !== text) { console.error(`extract-content: ${path} differs from v23`); bad++; }
  } else writeFileSync(path, text);
}
if (bad) process.exit(1);
console.log(`extract-content: ${check ? 'checked' : 'wrote'} ${Object.keys(files).length} files`);
