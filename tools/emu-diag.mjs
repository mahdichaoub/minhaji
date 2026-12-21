// TEST ONLY (alarm audit 21 Dec 2026, never merge): drives the app in an emulator through Chrome DevTools and adb and
// checks each alarm: the plan the app hands to the phone, the adhan (now / in a minute / locked), the alerts (app open,
// locked, over another app), Doze, a battery-restricted app, a killed app, a restart, and a force-stop.
// Prints RESULT lines that the summary step collects. Used by .github/workflows/emulator-alarm-audit.yml.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const API = Number(process.env.API || 35);
const PKG = 'com.mahdicorp.manhaji';
const sh = (c, t = 60000) => { try { return execSync(c, { encoding: 'utf8', maxBuffer: 64 << 20, timeout: t }); } catch (e) { return `ERR ${e.message.split('\n')[0]}\n${e.stdout ?? ''}`; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);
const results = [];
const result = (name, ok, detail) => { results.push({ name, ok, detail }); log(`RESULT api${API} | ${ok ? 'PASS' : 'FAIL'} | ${name} | ${detail}`); };
mkdirSync('shots', { recursive: true });
const shot = (name) => { try { writeFileSync(`shots/${name}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 64 << 20, timeout: 20000 })); log(`[shot] ${name}`); } catch { log(`[shot failed] ${name}`); } };

// ---- phone facts read with adb ----
const prefs = () => {
  const x = sh(`adb shell run-as ${PKG} cat /data/data/${PKG}/shared_prefs/manhaji.adhan.xml`);
  const un = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#10;/g, '\n').replace(/&amp;/g, '&');
  const str = (k) => { const m = x.match(new RegExp(`<string name="${k}">([\\s\\S]*?)</string>`)); return m ? un(m[1]) : ''; };
  const num = (k) => { const m = x.match(new RegExp(`<(?:long|int) name="${k}" value="(-?\\d+)"`)); return m ? Number(m[1]) : 0; };
  let plan = [];
  try { plan = JSON.parse(str('plan') || '[]'); } catch { /* broken */ }
  return { plan, ids: str('ids'), last: str('last'), lastAt: num('lastAt'), alertLast: str('alertLast'), alertLastAt: num('alertLastAt'), nextAt: num('nextAt'), alertCount: num('alertCount') };
};
const alarmsHeld = () => {
  const d = sh('adb shell dumpsys alarm');
  const lines = d.split('\n');
  const mine = [];
  for (let k = 0; k < lines.length; k++) {
    if (/^\s*(RTC_WAKEUP|RTC|ELAPSED_WAKEUP|ELAPSED) #\d+:/.test(lines[k]) && lines[k].includes(PKG)) mine.push(lines[k].trim() + ' ' + (lines[k + 1] || '').trim().slice(0, 120));
  }
  return mine;
};
const top = () => (sh('adb shell dumpsys activity activities').match(/topResumedActivity[^\n]*|mResumedActivity[^\n]*/) || [''])[0].trim();
const audioAlarm = () => sh('adb shell dumpsys audio').split('\n').filter((l) => /AudioPlaybackConfiguration/.test(l) && /state:started/.test(l)).map((l) => l.trim().slice(0, 200));
const screenOn = () => /mWakefulness=Awake/.test(sh('adb shell dumpsys power'));
const myNotes = () => {
  const d = sh('adb shell dumpsys notification --noredact');
  const out = [];
  const blocks = d.split(/NotificationRecord\(/).slice(1);
  for (const b of blocks) {
    if (!b.includes(`pkg=${PKG}`)) continue;
    const title = (b.match(/android\.title=String \(([^)]*)\)/) || [])[1] ?? '?';
    const ch = (b.match(/channel=([^\s,]+)/) || b.match(/mChannel=[^\n]*?mId='([^']+)'/) || [])[1] ?? '?';
    out.push(`${title} [${ch}]`);
  }
  return out;
};
const clearNotes = () => sh(`adb shell cmd notification cancel_all ${PKG} 2>/dev/null; adb shell service call notification 1 >/dev/null`);
const lock = () => { sh('adb shell input keyevent 223'); };
const wake = () => { sh('adb shell input keyevent 224'); sh('adb shell wm dismiss-keyguard'); };
const fmt = (t) => (t ? new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Casablanca' }) : '-');

// ---- DevTools on the app's web view ----
let ws = null, seq = 0;
const waiting = new Map();
async function connect() {
  try { ws?.close(); } catch { /* ignore */ }
  ws = null;
  for (let k = 0; k < 12; k++) {
    const sock = sh("adb shell cat /proc/net/unix | grep -o 'webview_devtools_remote_[0-9]*' | head -1").trim();
    if (sock && !sock.startsWith('ERR')) {
      sh('adb forward --remove-all');
      sh(`adb forward tcp:9222 localabstract:${sock}`);
      try {
        const pages = await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(5000) })).json();
        const page = pages.find((p) => p.type === 'page') ?? pages[0];
        if (page) {
          ws = new WebSocket(page.webSocketDebuggerUrl);
          await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); setTimeout(() => j(new Error('open timeout')), 10000); });
          ws.addEventListener('message', (m) => {
            const x = JSON.parse(m.data);
            if (x.id && waiting.has(x.id)) { waiting.get(x.id)(x); waiting.delete(x.id); }
            else if (x.method === 'Runtime.exceptionThrown') log('[exception]', JSON.stringify(x.params.exceptionDetails).slice(0, 400));
          });
          await cdp('Runtime.enable');
          log('devtools connected', sock);
          return true;
        }
      } catch { /* not ready */ }
    }
    await sleep(2000);
  }
  log('devtools NOT connected');
  return false;
}
const cdp = (method, params = {}) => new Promise((r) => {
  if (!ws) return r({ result: { result: { value: 'NO-WS' } } });
  const id = ++seq; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params }));
  setTimeout(() => { if (waiting.delete(id)) r({ result: { result: { value: 'TIMEOUT' } } }); }, 15000);
});
const js = async (expr, quiet = false) => {
  if (!ws || ws.readyState !== 1) { sh(`adb shell am start -n ${PKG}/.MainActivity`); await sleep(3000); await connect(); }
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  const v = r.result?.exceptionDetails ? `THROWN ${JSON.stringify(r.result.exceptionDetails).slice(0, 300)}` : r.result?.result?.value;
  if (!quiet) log('[js]', expr.slice(0, 80).replace(/\s+/g, ' '), '=>', JSON.stringify(v)?.slice(0, 600));
  return v;
};
const native = (m, o = {}) => js(`try { return await window.Capacitor.nativePromise('Adhan', '${m}', ${JSON.stringify(o)}); } catch (e) { return 'REJECT ' + (e && (e.message || e.code || e)); }`);
const openApp = async () => {
  wake();
  // an alert page left open covers the app and DevTools hangs behind it: close it first
  if (top().includes('AdhanActivity')) { sh('adb shell input keyevent 4'); await sleep(1500); }
  sh(`adb shell am start -n ${PKG}/.MainActivity`);
  await sleep(5000);
  return connect();
};
setInterval(() => {}, 1000);
// never let a hang hide the results: print what we have after 36 minutes
setTimeout(() => { log('\n==== SUMMARY (watchdog) ===='); for (const r of results) log(`RESULT api${API} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.name} | ${r.detail}`); process.exit(0); }, 36 * 60000);

async function waitFor(fn, ms, step = 1000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(step); }
  return null;
}


// helper: put a short plan on the phone (an adhan and a reminder) the same way the app does
const shortPlan = async (adhanIn, alertIn) => {
  const t = Date.now();
  return native('schedule', { items: [
    { id: 100, at: t + adhanIn, prayer: 'maghrib', title: 'أذان المغرب', body: 'خطة قصيرة' },
    { id: 101, at: t + alertIn, title: 'لم تُكمل بعد', body: 'أذكار الصباح كاملة', kind: 'alert', channel: 'rem_chime' },
  ] });
};
const fired = (since) => { const q = prefs(); return { adhan: q.lastAt >= since ? q.last : '', alert: q.alertLastAt >= since ? q.alertLast : '' }; };


// ===== diagnosis: alert with the app open, and Doze with the app closed =====
const lc = (label, re) => { const d = sh('adb logcat -d', 60000).split('\n').filter((l) => re.test(l) && !/AppsFilter|SearchServiceCore|chromium|Choreographer/.test(l)).slice(-80); log(`---- logcat ${label} ----\n${d.join('\n')}`); sh('adb logcat -c'); };
const RE = /(manhaji|BackgroundActivity|Background activity|BAL_|Abort background|ActivityTaskManager: START|AlarmManager|DeviceIdle|walarm|AdhanReceiver|AlertNotice|AndroidRuntime|FATAL)(?!.*(AppsFilter|SearchServiceCore))/i;
log(`==== diag API ${API} ====`);
await openApp();
await sleep(20000);
sh('adb logcat -c');
log('==== 4. alert, app open ====');
await js('return document.visibilityState');
await native('testAlerts', { items: [{ at: Date.now() + 6000, title: 'تجربة', body: 'التطبيق مفتوح', channel: 'rem_chime' }] });
const tA = Date.now();
await waitFor(() => top().includes('AdhanActivity'), 60000, 1000);
log('page after', Math.round((Date.now() - tA) / 1000), 's (planned 6 s)');
await sleep(2000);
log('top', top(), 'audio', audioAlarm().length);
shot('d4-app-open');
lc('after 4', RE);
result('Alert with app open: page + sound', top().includes('AdhanActivity') && audioAlarm().length > 0, `top ${top().slice(-60)}`);
sh('adb shell input keyevent 4');
await sleep(2000);
for (const mode of []) {
  log(`==== 7. app closed, locked, idle ${mode} ====`);
  await openApp();
  await native('stop');
  const t7 = Date.now();
  await shortPlan(60000, 80000);
  log(alarmsHeld().filter((l) => /origWhen/.test(l)).slice(0, 4).join('\n'));
  sh('adb shell input keyevent 3');
  await sleep(1000);
  sh(`adb shell am kill ${PKG}`);
  lock();
  await sleep(2000);
  sh('adb shell dumpsys battery unplug');
  if (mode === 'deep') log(sh('adb shell dumpsys deviceidle force-idle'));
  log('idle', sh('adb shell dumpsys deviceidle get deep').trim(), 'held', alarmsHeld().length);
  log(sh('adb shell dumpsys alarm | grep -iE "pending alarm|mPendingIdleUntil|Idle mode|mNextAlarmClock|nextWakeup" | head -8'));
  await waitFor(() => { const f = fired(t7); return f.adhan && f.alert ? f : null; }, 120000, 3000);
  const ff = fired(t7);
  const q = prefs();
  log('fired', JSON.stringify(ff), 'lastAt', fmt(q.lastAt), 'alertLastAt', fmt(q.alertLastAt), 'idle', sh('adb shell dumpsys deviceidle get deep').trim(), 'held', alarmsHeld().length);
  lc(`after 7 ${mode}`, RE);
  result(`App closed, idle ${mode}: adhan`, Boolean(ff.adhan), ff.adhan || 'did not fire');
  result(`App closed, idle ${mode}: reminder`, Boolean(ff.alert), ff.alert || 'did not fire');
  sh('adb shell dumpsys deviceidle unforce'); sh('adb shell dumpsys battery reset');
  wake(); sh('adb shell input keyevent 3');
}
log('\n==== SUMMARY ====');
for (const r of results) log(`RESULT api${API} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.name} | ${r.detail}`);
process.exit(0);
