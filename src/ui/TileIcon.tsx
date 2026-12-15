// Two-colour section icons for Home's six tiles (S18, handoff §4): simple filled shapes in emerald with one
// amber detail, on a 24 × 24 grid, drawn in-house. Colours come from CSS (.duo-a, .duo-b), never from here.
import type { ReactNode } from 'react';

export type TileIconName = 'today' | 'library' | 'quran' | 'tasbih' | 'nawawi' | 'calendar';

const A = 'duo-a';
const B = 'duo-b';

const SHAPES: Record<TileIconName, ReactNode> = {
  today: (
    <>
      <path
        className={A}
        fillRule="evenodd"
        d="M11 2h2v3h-2zM11 19h2v3h-2zM2 11h3v2H2zM19 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1zM12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zm0 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
      />
      <circle className={B} cx="12" cy="12" r="2.2" />
    </>
  ),
  library: (
    <>
      <rect className={A} x="3" y="3" width="8" height="8" rx="2.2" />
      <rect className={B} x="13" y="3" width="8" height="8" rx="2.2" />
      <rect className={A} x="3" y="13" width="8" height="8" rx="2.2" />
      <rect className={A} x="13" y="13" width="8" height="8" rx="2.2" />
    </>
  ),
  quran: (
    <>
      <path className={A} d="M11 6.2C9 4.8 6 4.3 3 4.7v13.6c3-.4 6 0 8 1.5zM13 6.2c2-1.4 5-1.9 8-1.5v13.6c-3-.4-6 0-8 1.5z" />
      <path className={B} d="M16.5 8.2l.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2z" />
    </>
  ),
  tasbih: (
    <>
      {[
        [9.8, 15.6], [6.5, 12.8], [5.7, 8.5], [7.9, 4.7], [12, 3.2],
        [16.1, 4.7], [18.3, 8.5], [17.5, 12.8], [14.2, 15.6],
      ].map(([x, y]) => <circle key={`${x}-${y}`} className={A} cx={x} cy={y} r="1.9" />)}
      <path className={B} d="M11 17h2v2.2l2 2.8H9l2-2.8z" />
    </>
  ),
  nawawi: (
    <>
      <path
        className={A}
        fillRule="evenodd"
        d="M5 2.5h9.5L19 7v14.5H5zM8 10.5v1.6h8v-1.6zm0 3.5v1.6h8V14zm0 3.5v1.6h4.5v-1.6z"
      />
      <path className={B} d="M14.5 2.5V7H19z" />
    </>
  ),
  calendar: (
    <>
      <path
        className={A}
        fillRule="evenodd"
        d="M6.5 4.5h11a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 18V8a3.5 3.5 0 0 1 3.5-3.5zM5 10v8a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18v-8z"
      />
      <rect className={A} x="7" y="2" width="2" height="4.5" rx="1" />
      <rect className={A} x="15" y="2" width="2" height="4.5" rx="1" />
      <circle className={B} cx="12" cy="14.7" r="2.4" />
    </>
  ),
};

export function TileIcon({ name, size = 28 }: { name: TileIconName; size?: number }) {
  return (
    <svg className="duo" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {SHAPES[name]}
    </svg>
  );
}
