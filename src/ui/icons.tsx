// The Nour icon family: 24 × 24, rounded 1.65 strokes in the current text colour, a soft fill on the main shape.
// Quran, Nawawi, tasbih and calendar follow reference/v23 index.html line 557; the others are drawn to match.
import type { ReactNode, SVGProps } from 'react';

const soft = { fill: 'currentColor', fillOpacity: 0.14 } as const;
const dot = { fill: 'currentColor', stroke: 'none' } as const;

const PATHS = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" {...soft} />
      <path d="M9.5 20.5v-5.5h5v5.5" />
    </>
  ),
  today: (
    <>
      <circle cx="12" cy="12" r="4.2" {...soft} />
      <path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M5.5 18.5l1.6-1.6M16.9 7.1l1.6-1.6" />
    </>
  ),
  quran: (
    <>
      <path d="M12 6.5C10 5 7 4.6 4 5v12.2c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V5c-3-.4-6 0-8 1.5z" {...soft} />
      <path d="M12 6.5v12.3" />
      <path d="M7 9.5h2M15 9.5h2" />
    </>
  ),
  nawawi: (
    <>
      <path d="M6.5 3.5h8l3.5 3.5v13.5H6.5z" {...soft} />
      <path d="M14.5 3.5V7H18" />
      <path d="M9.5 11.5h5M9.5 15h5M9.5 18h2.5" />
    </>
  ),
  tasbih: (
    <>
      {[
        [9.81, 15.61], [6.46, 12.8], [5.7, 8.49], [7.89, 4.7], [12, 3.2],
        [16.11, 4.7], [18.3, 8.49], [17.54, 12.8], [14.19, 15.61],
      ].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.55" {...dot} />)}
      <path d="M12 16.5v3" />
      <path d="M10.2 21.5l1.8-2.5 1.8 2.5z" fill="currentColor" fillOpacity={0.3} />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3.5" {...soft} />
      <path d="M3.5 10h17M8 3.2v3.6M16 3.2v3.6" />
      <circle cx="12" cy="15" r="1.5" {...dot} />
    </>
  ),
  library: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="2" {...soft} />
      <rect x="13" y="4" width="7" height="7" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
      <rect x="13" y="13" width="7" height="7" rx="2" {...soft} />
    </>
  ),
  progress: (
    <>
      <path d="M4.5 17a7.5 7.5 0 1 1 15 0" {...soft} />
      <path d="M12 17l3.5-5" />
      <circle cx="12" cy="17" r="1.4" {...dot} />
    </>
  ),
  programme: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="3" {...soft} />
      <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" />
    </>
  ),
  /** v23's menu button: four rounded squares (reference line 1193) */
  menu: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
    </>
  ),
  /** v23's location pin on the Home header (reference line 482) */
  pin: (
    <>
      <path d="M12 21.5s-7-5.8-7-11.5a7 7 0 0 1 14 0c0 5.7-7 11.5-7 11.5z" {...soft} />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  /** points to the next card in a right-to-left page */
  next: <path d="M15 5l-7 7 7 7" />,
  /** points to the previous card in a right-to-left page */
  prev: <path d="M9 5l7 7-7 7" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  /** start the automatic reading */
  play: <path d="M8 5.5v13l10.5-6.5z" {...soft} />,
  /** pause the automatic reading */
  pause: (
    <>
      <path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z" {...soft} />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  reset: (
    <>
      <path d="M5 12a7 7 0 1 0 2.1-5" />
      <path d="M5 4.5V8h3.5" />
    </>
  ),
  // The tasbih's bottom bar (reference/v23 index.html lines 1140–1143): range, daily target, vibration, stats.
  range: <path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.2" {...dot} />
    </>
  ),
  vibrate: (
    <>
      <rect x="8" y="3.5" width="8" height="17" rx="2.5" {...soft} />
      <path d="M4.5 8.5v7M19.5 8.5v7" />
    </>
  ),
  stats: (
    <>
      <rect x="4.5" y="12" width="3.5" height="8" rx="1.2" {...soft} />
      <rect x="10.25" y="5" width="3.5" height="15" rx="1.2" {...soft} />
      <rect x="16" y="9" width="3.5" height="11" rx="1.2" {...soft} />
    </>
  ),
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" {...soft} />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  // v23 BELLX (reference line 2970): the adhan bell turned off.
  bellx: (<><path d="M6 17v-6a6 6 0 0 1 9.4-5M18 11v6l1.5 2H5" /><path d="M10 21.5a2.2 2.2 0 0 0 4 0M4 4l16 16" /></>),
  // v23's «ضبط الأوقات» sliders (reference line 1150).
  tune: (<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" {...soft} /><circle cx="9" cy="17" r="2.2" {...soft} /></>),
  /** D-EASY-1: a cog (the earlier dot with rays looked like the sun beside it on Home) */
  settings: (<><path d="M10.1 5.3L10.4 2.8L13.6 2.8L13.9 5.3L15.5 5.9L17.4 4.4L19.6 6.6L18.1 8.5L18.7 10.1L21.2 10.4L21.2 13.6L18.7 13.9L18.1 15.5L19.6 17.4L17.4 19.6L15.5 18.1L13.9 18.7L13.6 21.2L10.4 21.2L10.1 18.7L8.5 18.1L6.6 19.6L4.4 17.4L5.9 15.5L5.3 13.9L2.8 13.6L2.8 10.4L5.3 10.1L5.9 8.5L4.4 6.6L6.6 4.4L8.5 5.9z" {...soft} /><circle cx="12" cy="12" r="3" /></>),
  // v23's own bar and rail icons (reference lines 1187-1191), S21.
  barHome: (<><path d="M4.5 21V11a7.5 7.5 0 0 1 15 0v10z" {...soft} /><path d="M9.5 21v-5.3a2.5 2.5 0 0 1 5 0V21" /><path d="M12 1.8v1.7" /></>),
  barToday: (<><rect x="4" y="3.5" width="16" height="17" rx="4" {...soft} /><path d="M8.5 9.2l1.6 1.6 2.9-3.2" /><path d="M8.5 15h7" /></>),
  barLibrary: (<><rect x="5.2" y="5.2" width="13.6" height="13.6" rx=".8" {...soft} /><rect x="5.2" y="5.2" width="13.6" height="13.6" rx=".8" transform="rotate(45 12 12)" /></>),
  barProgress: (<><path d="M4 18a8 8 0 0 1 16 0z" {...soft} /><path d="M12 18l3.2-4.8" /><circle cx="12" cy="18" r="1.2" /></>),
  moon: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" {...soft} />,
  /** v23 MLIC (reference 1450): «القائمة» on Home's first card. */
  list: (<><path d="M9 6.5h10M9 12h10M9 17.5h10" /><circle cx="5" cy="6.5" r="1.3" fill="currentColor" /><circle cx="5" cy="12" r="1.3" fill="currentColor" /><circle cx="5" cy="17.5" r="1.3" fill="currentColor" /></>),
  bookmark: <path d="M7 3.5h10v17l-5-4-5 4z" {...soft} />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name, size = 24, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      className="ic"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
