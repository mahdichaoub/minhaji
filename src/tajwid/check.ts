// The recitation check (D-TAJWID-3): Tilawa, loaded only when the user taps «ابدأ الفحص» on a «دورك» card. The first
// time it downloads the checker (model, reference and runtime files) from tilawa.dev once, then works offline from
// the browser cache. Usage counts are off. The microphone audio stays on the phone: it goes to Tilawa and to a
// MediaRecorder for «تلاوتي», nothing else.
import type { CheckMistake, CheckPosition } from './surah-logic';

type TilawaMod = typeof import('@tilawa/core/web');
type Tilawa = Awaited<ReturnType<TilawaMod['createTilawa']>>;

let ready: Promise<Tilawa> | null = null;
let mod: TilawaMod | null = null;

/** About how much the first download weighs, for the card's line. */
export const CHECKER_MB = 45;

export function loadChecker(onProgress: (fraction: number) => void): Promise<Tilawa> {
  if (!ready) {
    ready = import('@tilawa/core/web')
      .then((m) => { mod = m; return m.createTilawa({ telemetry: false, tier: 'lite', onProgress: (p) => onProgress(p.fraction ?? 0) }); })
      .catch((e: unknown) => {
        ready = null;
        throw e;
      });
  }
  return ready;
}

export interface Take {
  /** stops the microphone and the session; resolves with what the check read */
  stop: () => Promise<{ mistakes: CheckMistake[]; positions: CheckPosition[]; audio: Blob | null }>;
  cancel: () => void;
}

export class MicError extends Error {
  constructor(public reason: string) {
    super(reason);
  }
}

/** Starts one take of one ayah. Call `prepare` (from the tap) first so the microphone opens inside the gesture. */
export async function startTake(tilawa: Tilawa, s: number, a: number, prepared: ReturnType<TilawaMod['prepareMicrophone']>): Promise<Take> {
  const session = tilawa.startMemorization({ surah: s, fromAyah: a, toAyah: a }, { pronunciation: true, confirm: { after: 'next-word' } });
  const positions: CheckPosition[] = [];
  session.subscribe((e) => {
    if (e.type === 'position') positions.push({ state: e.state, observed: e.observed as CheckPosition['observed'] });
  });
  let recorder: MediaRecorder | null = null;
  const chunks: Blob[] = [];
  try {
    const stream = await prepared.stream;
    if (typeof MediaRecorder !== 'undefined') {
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
      recorder.start();
    }
  } catch (e) {
    prepared.release();
    throw new MicError((e as { name?: string }).name === 'NotAllowedError' ? 'denied' : 'unavailable');
  }
  let mic: Awaited<ReturnType<Tilawa['listen']>>;
  try {
    mic = await tilawa.listen(session, { prepared });
  } catch (e) {
    recorder?.stop();
    throw new MicError((e as { reason?: string }).reason ?? 'unavailable');
  }
  const recorded = () =>
    new Promise<Blob | null>((resolve) => {
      if (!recorder || recorder.state === 'inactive') return resolve(chunks.length ? new Blob(chunks, { type: chunks[0]!.type }) : null);
      recorder.onstop = () => resolve(chunks.length ? new Blob(chunks, { type: chunks[0]!.type }) : null);
      recorder.stop();
    });
  return {
    stop: async () => {
      const audio = await recorded();
      await mic.stop();
      const mistakes = (session.mistakes() as { errorClass: string; location: CheckMistake['location'] }[]).map((m) => ({ errorClass: m.errorClass, location: m.location }));
      return { mistakes, positions, audio };
    },
    cancel: () => {
      void recorded();
      void mic.stop();
    },
  };
}

/** Called synchronously in the tap that starts a take, once the checker is loaded (opens the microphone in the gesture). */
export function prepareMic(): ReturnType<TilawaMod['prepareMicrophone']> {
  if (!mod) throw new MicError('unavailable');
  return mod.prepareMicrophone();
}
