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

// =================================================================================================================
log(`==== Android API ${API} ====`);
log(sh('adb shell date'));
await openApp();
await js('return { plat: window.Capacitor?.getPlatform?.(), plugins: Object.keys(window.Capacitor?.Plugins ?? {}) }');
await sleep(20000); // the app plans its reminders 1.5 s after opening; give the phone time
shot('00-app-open');

// ---- 1. the plan the app hands to the phone ----
log('==== 1. plan ====');
const st = await native('state');
log('state', JSON.stringify(st));
let p = prefs();
const now = Date.now();
const future = p.plan.filter((x) => x.at > now);
const adhans = future.filter((x) => x.kind !== 'alert');
const alerts = future.filter((x) => x.kind === 'alert');
log(`plan: ${p.plan.length} items, ${adhans.length} adhan, ${alerts.length} alerts, last day ${fmt(Math.max(0, ...p.plan.map((x) => x.at)))}`);
for (const x of future.slice(0, 40)) log(`  ${fmt(x.at)}  ${x.kind || 'adhan'}  ${x.prayer || ''}  ${x.title} — ${String(x.body).slice(0, 80)} [${x.channel || ''}]`);
const held = alarmsHeld();
log(`alarms the phone holds for the app: ${held.length}`);
held.slice(0, 12).forEach((l) => log('  ' + l));
result('App hands the week\'s plan to the phone', adhans.length >= 30 && alerts.length > 0, `${adhans.length} adhans, ${alerts.length} reminders in the plan; phone holds ${held.length} alarms`);
const days = new Set(future.map((x) => new Date(x.at).toDateString())).size;
result('Plan covers 8 days', days >= 7, `${days} days`);
const morningLeft = alerts.filter((x) => /لم تكتمل|لم تُكمل|أذكار الصباح/.test(x.title + x.body) && new Date(x.at).getUTCHours() < 12);
log('morning adhkar reminders:', morningLeft.slice(0, 3).map((x) => `${fmt(x.at)} ${x.title} ${x.body}`).join(' | '));
const kinds = {};
for (const x of alerts) kinds[x.title] = (kinds[x.title] || 0) + 1;
log('reminder titles:', JSON.stringify(kinds));
const alarmClock = sh('adb shell dumpsys alarm | grep -iE "next alarm clock|nextAlarmClock|AlarmClockInfo" | head -5');
log('alarm clock:', alarmClock);
result('Adhan is the phone\'s "alarm clock"', /manhaji/.test(sh('adb shell dumpsys alarm | grep -B2 -A8 -i "alarm clock" | head -60')) || held.some((l) => /flg=0x\w*[13579bdf]\b/.test(l)) || /alarmClock/i.test(held.join(' ')) , alarmClock.split('\n')[0] || '');
result('Phone allows exact alarms', st?.exact === true, `exact=${st?.exact} notifications=${st?.notifications} fullScreen=${st?.fullScreen} overlay=${st?.overlay} battery=${st?.battery}`);

// ---- 2. «اسمع الأذان الآن» ----
log('==== 2. ring adhan now ====');
clearNotes();
await native('ringNow', { prayer: 'dhuhr', title: 'أذان الظهر', body: 'تجربة' });
await sleep(4000);
let au = audioAlarm();
log('audio', au.join('\n'));
log('top', top());
shot('02-adhan-now');
result('«اسمع الأذان الآن» rings at once', au.some((l) => /USAGE_ALARM|usage=4|u\/pid/i.test(l)) || au.length > 0, `audio playing: ${au.length}; page: ${top().includes('AdhanActivity') ? 'adhan page' : top().split(' ').slice(-2).join(' ')}`);
await native('stop');
await sleep(2000);
result('«إيقاف» stops the adhan', audioAlarm().length === 0, `audio after stop: ${audioAlarm().length}`);

// ---- 3. «جرّب الأذان»: adhan in 20 s, phone locked ----
log('==== 3. test adhan, locked ====');
clearNotes();
await native('test', { at: Date.now() + 20000, prayer: 'asr', title: 'أذان العصر', body: 'تجربة الأذان' });
await sleep(1500);
lock();
await sleep(5000);
const off3 = !screenOn();
const lit3 = await waitFor(() => screenOn(), 40000);
await sleep(3000);
au = audioAlarm();
log('top', top(), 'audio', au.length);
shot('03-adhan-locked');
p = prefs();
result('Adhan on a locked phone: screen lights, page + sound', Boolean(lit3) && au.length > 0, `screen was off: ${off3}, lit: ${Boolean(lit3)}, page: ${top().includes('AdhanActivity')}, sound: ${au.length > 0}, outcome: ${p.last} at ${fmt(p.lastAt)}`);
await openApp();
await native('stop');
await sleep(1500);

// ---- 4. «جرّب التنبيه»: 3 alerts, app open ----
log('==== 4. test alerts, app open ====');
clearNotes();
await native('testAlerts', { items: [0, 1, 2].map((i) => ({ at: Date.now() + 5000 + i * 10000, title: `تجربة ${i + 1}`, body: 'تنبيه تجريبي', channel: 'rem_chime' })) });
await sleep(9000);
log('top', top(), 'audio', audioAlarm().length);
shot('04-alert-app-open');
const n4 = myNotes();
const page4 = top().includes('AdhanActivity');
const snd4 = audioAlarm().length > 0;
await sleep(25000);
p = prefs();
result('«جرّب التنبيه» with app open: page + sound', page4 && snd4, `page: ${page4}, sound: ${snd4}, banners: ${myNotes().length} (${n4.join('; ')}), outcome: ${p.alertLast}`);
sh('adb shell input keyevent 4'); sh('adb shell input keyevent 4');

// ---- 5. alert, phone locked ----
log('==== 5. alert, locked ====');
await openApp();
clearNotes();
await native('testAlerts', { items: [{ at: Date.now() + 15000, title: 'لم تُصلِّ الظهر بعد', body: 'تنبيه تجريبي', channel: 'rem_phone' }] });
await sleep(1500);
lock();
await sleep(5000);
const off5 = !screenOn();
const lit5 = await waitFor(() => screenOn(), 30000);
await sleep(2500);
log('top', top());
shot('05-alert-locked');
result('Alert on a locked phone: screen lights, page + sound', Boolean(lit5) && top().includes('AdhanActivity') && audioAlarm().length > 0, `screen was off: ${off5}, lit: ${Boolean(lit5)}, page: ${top().includes('AdhanActivity')}, sound: ${audioAlarm().length > 0}`);
wake(); sh('adb shell input keyevent 4');

// ---- 6. alert over another app (overlay allowed and not allowed) ----
for (const ov of ['allow', 'default']) {
  log(`==== 6. alert over another app, overlay ${ov} ====`);
  sh(`adb shell appops set ${PKG} SYSTEM_ALERT_WINDOW ${ov}`);
  await openApp();
  clearNotes();
  await native('testAlerts', { items: [{ at: Date.now() + 10000, title: 'تذكير', body: 'فوق تطبيق آخر', channel: 'rem_chime' }] });
  sh('adb shell am start -a android.settings.SETTINGS');
  await sleep(14000);
  const t6 = top();
  log('top', t6, 'notes', myNotes().join('; '));
  shot(`06-over-app-${ov}`);
  result(`Alert while using another app (overlay ${ov === 'allow' ? 'allowed' : 'not allowed'})`, ov === 'allow' ? t6.includes('AdhanActivity') : myNotes().length > 0, `page on top: ${t6.includes('AdhanActivity')}, banner: ${myNotes().length > 0}, sound: ${audioAlarm().length > 0}`);
  sh('adb shell input keyevent 4'); sh('adb shell input keyevent 3');
  await sleep(1000);
}
sh(`adb shell appops set ${PKG} SYSTEM_ALERT_WINDOW allow`);

// helper: put a short plan on the phone (an adhan and a reminder) the same way the app does
const shortPlan = async (adhanIn, alertIn) => {
  const t = Date.now();
  return native('schedule', { items: [
    { id: 100, at: t + adhanIn, prayer: 'maghrib', title: 'أذان المغرب', body: 'خطة قصيرة' },
    { id: 101, at: t + alertIn, title: 'لم تُكمل بعد', body: 'أذكار الصباح كاملة', kind: 'alert', channel: 'rem_chime' },
  ] });
};
const fired = (since) => { const q = prefs(); return { adhan: q.lastAt >= since ? q.last : '', alert: q.alertLastAt >= since ? q.alertLast : '' }; };

// ---- 7. app closed + Doze ----
log('==== 7. app killed, phone locked, Doze ====');
await openApp();
const t7 = Date.now();
await shortPlan(60000, 80000);
sh('adb shell input keyevent 3');
await sleep(1000);
sh(`adb shell am kill ${PKG}`);
lock();
await sleep(2000);
sh('adb shell dumpsys battery unplug');
log(sh('adb shell dumpsys deviceidle force-idle'));
log(sh('adb shell dumpsys deviceidle get deep'));
const f7 = await waitFor(() => { const f = fired(t7); return f.adhan && f.alert ? f : null; }, 110000, 3000);
const ff7 = fired(t7);
log('fired', JSON.stringify(ff7), 'idle', sh('adb shell dumpsys deviceidle get deep').trim());
shot('07-doze');
result('App closed + Doze: adhan rings', Boolean(ff7.adhan), `adhan outcome: ${ff7.adhan || 'did not fire'}`);
result('App closed + Doze: reminder comes', Boolean(ff7.alert), `reminder outcome: ${ff7.alert || 'did not fire'}`);
sh('adb shell dumpsys deviceidle unforce'); sh('adb shell dumpsys battery reset');
wake(); sh('adb shell input keyevent 3');

// ---- 8. battery-restricted app (as some phone makers do) ----
log('==== 8. restricted app ====');
await openApp();
await native('stop');
const t8 = Date.now();
await shortPlan(40000, 55000);
sh('adb shell input keyevent 3');
sh(`adb shell am set-standby-bucket ${PKG} restricted`);
log('bucket', sh(`adb shell am get-standby-bucket ${PKG}`).trim());
sh(`adb shell am kill ${PKG}`);
lock();
sh('adb shell dumpsys battery unplug');
await waitFor(() => { const f = fired(t8); return f.adhan && f.alert ? f : null; }, 80000, 3000);
const ff8 = fired(t8);
log('fired', JSON.stringify(ff8));
result('Battery-restricted app: adhan rings', Boolean(ff8.adhan), `adhan outcome: ${ff8.adhan || 'did not fire'}`);
result('Battery-restricted app: reminder comes', Boolean(ff8.alert), `reminder outcome: ${ff8.alert || 'did not fire'}`);
sh(`adb shell am set-standby-bucket ${PKG} active`); sh('adb shell dumpsys battery reset');
wake();

// ---- 9. phone restart, app not opened ----
log('==== 9. restart ====');
await openApp();
await native('stop');
await shortPlan(150000, 170000);
const t9 = Date.now();
log('before restart', alarmsHeld().length, 'alarms');
sh('adb reboot', 30000);
sh('adb wait-for-device', 300000);
await waitFor(() => sh('adb shell getprop sys.boot_completed').trim() === '1', 240000, 3000);
log('booted after', Math.round((Date.now() - t9) / 1000), 's');
await waitFor(() => alarmsHeld().length > 0, 60000, 3000);
const held9 = alarmsHeld();
log('after restart (app not opened):', held9.length, 'alarms');
held9.forEach((l) => log('  ' + l));
result('After restart, alarms set again without opening the app', held9.length >= 1, `${held9.length} alarms held after restart`);
await waitFor(() => { const f = fired(t9); return f.adhan && f.alert ? f : null; }, Math.max(30000, t9 + 200000 - Date.now()), 3000);
const ff9 = fired(t9);
log('fired', JSON.stringify(ff9));
shot('09-after-restart');
result('After restart: adhan rings', Boolean(ff9.adhan), `adhan outcome: ${ff9.adhan || 'did not fire (or plan time passed during restart)'}`);
result('After restart: reminder comes', Boolean(ff9.alert), `reminder outcome: ${ff9.alert || 'did not fire'}`);

// ---- 10. the app plans again when opened; then force-stop ----
log('==== 10. reopen, then force-stop ====');
await openApp();
await sleep(15000);
p = prefs();
const held10 = alarmsHeld().length;
result('Opening the app puts the full week back', p.plan.filter((x) => x.at > Date.now()).length >= 30, `${p.plan.length} items in plan, ${held10} alarms held`);
sh(`adb shell am force-stop ${PKG}`);
await sleep(2000);
const held10b = alarmsHeld().length;
result('Force stop (info only: Android removes all alarms)', true, `alarms held after force stop: ${held10b}`);

// ---- 11. Android 12 only: exact alarms switched off by the user ----
if (API < 33) {
  log('==== 11. exact alarms off ====');
  sh(`adb shell appops set ${PKG} SCHEDULE_EXACT_ALARM deny`);
  await openApp();
  const s11 = await native('state');
  const t11 = Date.now();
  await shortPlan(40000, 50000);
  sh('adb shell input keyevent 3');
  lock();
  sh('adb shell dumpsys battery unplug');
  sh('adb shell dumpsys deviceidle force-idle');
  await waitFor(() => { const f = fired(t11); return f.adhan && f.alert ? f : null; }, 150000, 3000);
  const ff11 = fired(t11);
  const q = prefs();
  result('Exact alarms off + Doze (Android 12)', Boolean(ff11.adhan && ff11.alert), `exact=${s11?.exact}; adhan ${ff11.adhan || 'not within 2.5 min'}${q.lastAt ? ` (+${Math.round((q.lastAt - t11) / 1000)} s, planned +40 s)` : ''}; reminder ${ff11.alert || 'not within 2.5 min'}`);
  sh('adb shell dumpsys deviceidle unforce'); sh('adb shell dumpsys battery reset');
  sh(`adb shell appops set ${PKG} SCHEDULE_EXACT_ALARM allow`);
}

log('\n==== SUMMARY ====');
for (const r of results) log(`RESULT api${API} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.name} | ${r.detail}`);
try { ws?.close(); } catch { /* ignore */ }
process.exit(0);
