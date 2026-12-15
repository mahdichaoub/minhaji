// The opening animation (D-SPLASH-1, Mahdi's request of 15 Dec 2026): darkness, a soft golden light, gold dust,
// the mihrab emblem rising into place, the name with a light sweep, the tagline, a last halo, then the app.
// Only CSS transforms and opacity move (60 FPS on Android); React renders it 3 times in all (play, leave, gone).
// The app is already drawn underneath, so the opening fades straight into Home: no blank frame.
// Tap anywhere or press back to skip. With reduced motion, only the still last frame shows, briefly.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from './motion';
import { SPLASH, SPLASH_TIME } from './tokens';
import { useBackLayer } from './back';
import './splash.css';

export const SPLASH_TITLE = 'منهاجي الإيماني';
export const SPLASH_TAGLINE = 'تعلم • قرب • اطمئن';

/** The fade into the app, in ms (matches .splash.is-leaving in splash.css). */
const LEAVE_MS = SPLASH_TIME.end - SPLASH_TIME.leave;

const stillMotion = () =>
  prefersReducedMotion() || (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce');

/** The splash colours as CSS variables, from the tokens (rule 8: no raw colour here). */
const VARS = {
  '--sp-bg': SPLASH.bg,
  '--sp-deep': SPLASH.deep,
  '--sp-gold': SPLASH.gold,
  '--sp-gold-light': SPLASH.goldLight,
  '--sp-gold-deep': SPLASH.goldDeep,
  '--sp-tagline': SPLASH.tagline,
  '--sp-light': SPLASH.light,
  '--sp-faint': SPLASH.faint,
  '--sp-glow': SPLASH.glow,
  '--sp-shade': SPLASH.shade,
  '--sp-leave': LEAVE_MS + 'ms',
} as CSSProperties;

/**
 * Gold dust: [left %, top %, size px, float ms, delay ms, depth]. Fixed, so every opening looks the same and
 * nothing is computed on the phone. Near specks (depth 2) are bigger, brighter and drift further: depth.
 */
const DUST: ReadonlyArray<readonly [number, number, number, number, number, 0 | 1 | 2]> = [
  [12, 22, 3, 5200, 300, 1], [84, 18, 2, 6100, 500, 0], [26, 64, 4, 4800, 700, 2], [70, 72, 3, 5600, 400, 1],
  [48, 12, 2, 6400, 900, 0], [91, 46, 3, 5000, 600, 1], [6, 50, 2, 6200, 800, 0], [60, 34, 2, 5800, 1000, 0],
  [36, 86, 3, 5300, 500, 1], [78, 90, 4, 4700, 650, 2], [18, 38, 2, 6000, 1100, 0], [55, 80, 2, 5900, 750, 0],
  [88, 62, 2, 6300, 950, 0], [30, 8, 3, 5400, 450, 1], [66, 52, 4, 4900, 850, 2], [8, 80, 3, 5500, 550, 1],
];

/** The mihrab emblem: a pointed arch, an inner arch, the eight-pointed star and a crescent, in gold. */
function Emblem() {
  const stop = (offset: string, v: string) => <stop offset={offset} style={{ stopColor: `var(${v})` }} />;
  const arch = 'M22 146V70C22 44 44 30 60 16C76 30 98 44 98 70V146Z';
  return (
    <svg className="splash-emblem-art" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sp-gold" x1="0" y1="0" x2="0.35" y2="1">
          {stop('0', '--sp-gold-light')}
          {stop('0.45', '--sp-gold')}
          {stop('1', '--sp-gold-deep')}
        </linearGradient>
        <linearGradient id="sp-niche" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--sp-bg)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sp-deep)' }} />
        </linearGradient>
        <linearGradient id="sp-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--sp-gold-light)', stopOpacity: 0 }} />
          <stop offset="0.5" style={{ stopColor: 'var(--sp-gold-light)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--sp-gold-light)', stopOpacity: 0 }} />
        </linearGradient>
        <clipPath id="sp-arch"><path d={arch} /></clipPath>
      </defs>
      {/* the niche */}
      <path d={arch} fill="url(#sp-niche)" stroke="url(#sp-gold)" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M33 146V74C33 55 49 43 60 32C71 43 87 55 87 74V146" fill="none" stroke="url(#sp-gold)" strokeWidth="1.4" opacity="0.8" />
      {/* the eight-pointed star (two squares) with its centre */}
      <g transform="translate(60 88)" fill="none" stroke="url(#sp-gold)" strokeWidth="2" strokeLinejoin="round">
        <rect x="-14" y="-14" width="28" height="28" />
        <rect x="-14" y="-14" width="28" height="28" transform="rotate(45)" />
        <circle r="6.5" fill="url(#sp-gold)" stroke="none" />
      </g>
      {/* the step at the foot */}
      <path d="M14 146H106" stroke="url(#sp-gold)" strokeWidth="3.2" strokeLinecap="round" />
      {/* the crescent over the arch */}
      <path d="M64 1.5A7.5 7.5 0 1 0 64 13.5A6 6 0 1 1 64 1.5Z" fill="url(#sp-gold)" />
      {/* a light reflection crossing the gold once */}
      <g clipPath="url(#sp-arch)">
        <rect className="splash-emblem-shine" x="-40" y="0" width="36" height="150" fill="url(#sp-shine)" />
      </g>
    </svg>
  );
}

/** The geometric ground: a field of eight-pointed stars, barely visible. */
function Pattern() {
  return (
    <svg className="splash-pattern" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="sp-khatam" width="56" height="56" patternUnits="userSpaceOnUse">
          <g transform="translate(28 28)" fill="none" stroke="var(--sp-gold)" strokeWidth="0.9">
            <rect x="-11" y="-11" width="22" height="22" />
            <rect x="-11" y="-11" width="22" height="22" transform="rotate(45)" />
          </g>
          <path d="M0 0L12 12M56 0L44 12M0 56L12 44M56 56L44 44" stroke="var(--sp-gold)" strokeWidth="0.9" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sp-khatam)" />
    </svg>
  );
}

type Phase = 'play' | 'leave' | 'gone';

/** The opening over the app. Renders nothing once it has ended. */
export function Splash({ onDone }: { onDone?: () => void }) {
  const [still] = useState(stillMotion);
  const [phase, setPhase] = useState<Phase>('play');
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const finish = useCallback(() => {
    clear();
    setPhase('gone');
  }, []);
  const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  useEffect(() => {
    if (still) at(SPLASH_TIME.still, finish);
    else {
      at(SPLASH_TIME.leave, () => setPhase('leave'));
      at(SPLASH_TIME.end, finish);
    }
    return clear;
  }, []);

  useEffect(() => {
    if (phase === 'gone') onDone?.();
  }, [phase, onDone]);

  const skip = () => {
    if (phase === 'gone') return;
    if (still) return finish();
    if (phase === 'leave') return;
    clear();
    setPhase('leave');
    at(LEAVE_MS, finish);
  };
  useBackLayer(phase !== 'gone', skip);

  if (phase === 'gone') return null;
  return (
    <div
      className={'splash' + (phase === 'leave' ? ' is-leaving' : '') + (still ? ' is-still' : '')}
      style={VARS}
      data-testid="splash"
      dir="rtl"
    >
      <div className="splash-ground" aria-hidden="true" />
      <div className="splash-far" aria-hidden="true"><Pattern /></div>
      <div className="splash-light" aria-hidden="true" />
      <div className="splash-dust" aria-hidden="true">
        {DUST.map(([x, y, s, d, delay, depth], i) => (
          <i
            key={i}
            className={`splash-speck d${depth}`}
            style={{ left: x + '%', top: y + '%', width: s, height: s, animationDuration: `1200ms, ${d}ms`, animationDelay: `${delay}ms, ${delay}ms` }}
          />
        ))}
      </div>
      <div className="splash-stage">
        <div className="splash-emblem">
          <div className="splash-halo" aria-hidden="true" />
          <Emblem />
        </div>
        <p className="splash-title" data-text={SPLASH_TITLE}>{SPLASH_TITLE}</p>
        <div className="splash-rule" aria-hidden="true"><span /></div>
        <p className="splash-tagline">{SPLASH_TAGLINE}</p>
      </div>
      <button type="button" className="splash-skip" aria-label="تخطّي البداية" onClick={skip} />
    </div>
  );
}
