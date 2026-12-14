/** Date and clock helpers. Local time (the phone's zone, Africa/Casablanca for Mahdi). Same results as v23 (reference 1518–1521). */

/** Day key `YYYY-MM-DD`, used as the key of a day's saved records. */
export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Minutes since local midnight. */
export const toMinutes = (d: Date): number => d.getHours() * 60 + d.getMinutes();

/** Minutes (any number, wraps around the day) to `HH:MM`. */
export const minutesToHM = (m: number): string => {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** `HH:MM` to minutes since midnight. */
export const hmToMinutes = (s: string): number => {
  const [a = 0, b = 0] = s.split(':').map(Number);
  return a * 60 + b;
};

/** Clock time as shown in the app: 24 h, Latin digits, e.g. `05:51`. */
export const formatTime = (d: Date): string => minutesToHM(toMinutes(d));

/** A copy of `d` moved by `n` whole days (local calendar). */
export const addDays = (d: Date, n: number): Date => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
